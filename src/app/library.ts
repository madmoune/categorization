import { FirebaseService } from './firebase.service';
import { computed, Injectable, signal, inject, DestroyRef } from '@angular/core';
import type { Library, Source, Analysis } from './exchange';
import initial from '../../public/exemples/suggestions.json';
import examples from '../../public/exemples/analyses.json';
import index from './puzzles.json';

export const defaultTheme = 'Puzzle hunt';
export const storageKey = 'categorization.research.v1';
export interface CatalogItem {
  id: string;
  title: string;
  type: string;
  category: string;
  status: 'À analyser' | 'En cours' | 'Classé' | 'À réviser' | 'Écarté' | 'Aperçu';
  theme?: string;
  sourceUrl?: string;
  url?: string;
  solutionUrl?: string;
  principle?: string;
  summary: string;
  tags: string[];
  updatedAt: string;
}

type Workspace = Library & { manual: CatalogItem[]; themes: string[]; activeTheme: string };
export type Entry = {
  title: string;
  url: string;
  solutionUrl?: string;
  source: Source;
  analysis?: Analysis;
  preview?: (typeof examples.analyses)[number];
};
const normalize = (value: string) => value.trim().toLowerCase();
export const sameTheme = (a: string, b: string) => normalize(a) === normalize(b);

function initialize(raw: string | null): Workspace {
  const previous: Partial<Workspace> = raw ? JSON.parse(raw) : {};
  const sources = [...(previous.sources ?? [])];
  for (const s of initial.sources) {
    if (!sources.some((x) => x.url === s.url)) sources.push({ ...s, decision: 'pending' });
  }
  const themes = [defaultTheme];
  for (const name of [...(previous.themes ?? []), ...sources.map((s) => s.type)]) {
    if (name.trim() && !themes.some((t) => sameTheme(t, name))) themes.push(name.trim());
  }
  return {
    sources,
    manual: previous.manual ?? [],
    analyses: previous.analyses ?? [],
    themes,
    activeTheme: themes.find((t) => t === previous.activeTheme) ?? defaultTheme,
  };
}

@Injectable({ providedIn: 'root' })
export class LibraryStore {
  readonly firebase = inject(FirebaseService);
  readonly status = signal('Cet appareil');
  readonly account = signal<string | null>(null);
  readonly busy = signal(false);
  readonly dirty = signal(false);
  private revision = 0;
  private session = 0;
  private saved: string | null = null;
  private readonly state = signal<Workspace>(initialize(null));
  readonly manual = computed(() =>
    this.state().manual.filter((item) => item.theme === this.theme()),
  );
  readonly theme = computed(() => this.state().activeTheme);
  readonly themes = computed(() => this.state().themes);
  readonly error = signal('');
  private locked = false;
  readonly library = computed<Library>(() => {
    const data = this.state();
    const sources = data.sources.filter((s) => sameTheme(s.type, data.activeTheme));
    const urls = new Set(sources.map((s) => s.url));
    return { sources, analyses: data.analyses.filter((a) => urls.has(a.sourceUrl)) };
  });
  readonly entries = computed(() => {
    const { sources, analyses } = this.library();
    return sources.flatMap((source) => {
      const rows = new Map<string, Entry>();
      const archive = index.find((s) => s.sourceUrl === source.url);
      for (const p of [...(source.puzzles ?? []), ...(archive?.puzzles ?? [])]) {
        const preview = examples.analyses.find(
          (a) => a.sourceUrl === source.url && a.url === p.url,
        );
        rows.set(p.url, { ...p, source, preview });
      }
      for (const a of analyses) {
        if (a.sourceUrl !== source.url) continue;
        rows.set(a.url, {
          title: a.title,
          url: a.url,
          source,
          analysis: a,
          solutionUrl: a.solutionUrl ?? rows.get(a.url)?.solutionUrl,
        });
      }
      return Array.from(rows.values());
    });
  });
  constructor() {
    this.restoreLocal();
    const unwatch = this.firebase.watch((uid) => {
      if (uid !== this.account()) void this.connect(uid);
    });
    inject(DestroyRef).onDestroy(unwatch);
  }
  private restoreLocal() {
    this.status.set('Cet appareil');
    try {
      this.saved = localStorage.getItem(storageKey);
      this.state.set(initialize(this.saved));
    } catch {
      this.locked = true;
      this.error.set('Stockage local inaccessible. Écriture suspendue.');
    }
  }
  async connect(uid: string | null) {
    const session = ++this.session;
    this.account.set(uid);
    this.error.set('');
    this.dirty.set(false);
    this.busy.set(false);
    this.locked = false;
    this.state.set(initialize(null));
    if (!uid) {
      this.restoreLocal();
      return;
    }
    this.status.set('Chargement…');
    this.busy.set(true);
    this.locked = true;
    try {
      const data = await this.firebase.load(uid);
      if (session !== this.session) return;
      this.revision = data.revision;
      this.state.set(initialize(data.raw));
      this.status.set('Compte Google');
      this.locked = false;
    } catch {
      if (session === this.session) {
        this.error.set(
          'Lecture Firestore impossible. Vérifie la connexion et les règles. Écriture suspendue.',
        );
        this.status.set('Accès indisponible');
      }
    } finally {
      if (session === this.session) this.busy.set(false);
    }
  }
  async sync() {
    const uid = this.account(),
      session = this.session;
    if (!uid || this.busy()) return;
    if (this.locked) {
      await this.connect(uid);
      return;
    }
    this.busy.set(true);
    this.status.set('Enregistrement…');
    try {
      while (this.dirty() && session === this.session) {
        const current = this.state();
        await this.firebase.save(uid, JSON.stringify(current), this.revision);
        if (session !== this.session) return;
        this.revision++;
        if (this.state() === current) this.dirty.set(false);
      }
      this.status.set('Enregistré sur Firebase');
      this.error.set('');
    } catch (e) {
      if (session !== this.session) return;
      this.status.set('Non enregistré');
      this.error.set(
        e instanceof Error && e.message === 'conflict'
          ? 'Le compte a changé sur un autre appareil. Exporte tes changements avant de recharger.'
          : 'Enregistrement Firestore impossible. Ne ferme pas cet onglet avant de réessayer.',
      );
    } finally {
      if (session === this.session) this.busy.set(false);
    }
  }
  addManual(items: CatalogItem[]) {
    return this.commit({ ...this.state(), manual: [...items, ...this.state().manual] });
  }
  changeTheme(value: string) {
    const name = value.trim();
    if (!name) return false;
    const old = this.state();
    const existing = old.themes.find((t) => sameTheme(t, name));
    return this.commit({
      ...old,
      themes: existing ? old.themes : [...old.themes, name],
      activeTheme: existing ?? name,
    });
  }
  save(next: Library) {
    const old = this.state();
    const others = old.sources.filter((s) => !sameTheme(s.type, old.activeTheme));
    const urls = new Set(others.map((s) => s.url));
    if (next.sources.some((s) => !sameTheme(s.type, old.activeTheme) || urls.has(s.url))) {
      this.error.set(
        'Une collection correspond à un autre thème. Vérifie le thème actif et les URL.',
      );
      return false;
    }
    return this.commit({
      ...old,
      sources: [...others, ...next.sources],
      analyses: [...old.analyses.filter((a) => urls.has(a.sourceUrl)), ...next.analyses],
    });
  }
  private commit(next: Workspace) {
    if (this.locked) return false;
    try {
      if (this.account()) {
        if (new TextEncoder().encode(JSON.stringify(next)).length > 900000) {
          this.error.set(
            'Espace trop volumineux pour cette version. Exporte les fiches avant de continuer.',
          );
          return false;
        }
        this.state.set(next);
        this.dirty.set(true);
        void this.sync();
        return true;
      }
      if (localStorage.getItem(storageKey) !== this.saved) {
        this.error.set(
          'Les données ont changé dans une autre fenêtre. Recharge la page avant de continuer.',
        );
        return false;
      }
      const raw = JSON.stringify(next);
      localStorage.setItem(storageKey, raw);
      this.saved = raw;
      this.state.set(next);
      this.error.set('');
      return true;
    } catch {
      this.error.set('Enregistrement impossible. Vérifie l’espace disponible.');
      return false;
    }
  }
}
