import { LibraryStore, Entry, CatalogItem } from './library';
import { HostListener, inject } from '@angular/core';
import { Research } from './research';
import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FirebaseService } from './firebase.service';

function asItem(e: Entry): CatalogItem {
  const data = e.analysis ?? e.preview;
  const status = e.analysis?.decision;
  return {
    id: JSON.stringify([e.source.url, e.url]),
    title: e.title,
    type: e.source.type === 'Puzzle hunt' ? 'Énigme' : 'Fiche',
    category: data?.category ?? '',
    tags: data?.mechanics ?? [],
    updatedAt: e.source.title,
    status:
      status === 'approved'
        ? 'Classé'
        : status === 'rejected'
          ? 'Écarté'
          : status === 'pending'
            ? 'À réviser'
            : e.preview
              ? 'Aperçu'
              : 'À analyser',
    summary: data?.description ?? '',
    principle: data?.principle,
    sourceUrl: e.source.url,
    url: e.url,
    solutionUrl: e.solutionUrl,
  };
}

@Component({
  selector: 'app-root',
  imports: [Research, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor(readonly firebase: FirebaseService) {}
  readonly store = inject(LibraryStore);

  readonly hunt = signal('');
  readonly onlyAnalysis = signal(false);
  @HostListener('window:beforeunload', ['$event'])
  warnBeforeLeaving(event: BeforeUnloadEvent) {
    if (this.store.dirty()) {
      event.preventDefault();
      event.returnValue = true;
    }
  }
  readonly newTheme = signal('');
  readonly creating = signal(false);
  readonly items = computed(() => [
    ...this.store.manual(),
    ...this.store
      .entries()
      .map(asItem)
      .sort((a, b) => Number(!!b.summary) - Number(!!a.summary)),
  ]);
  readonly analyzed = computed(() => this.items().filter((item) => item.principle).length);
  switchTheme(name: string) {
    if (!this.store.changeTheme(name)) return;
    this.newTheme.set('');
    this.creating.set(false);
    this.clearFilters();
    this.setView('research');
  }
  clearFilters() {
    this.hunt.set('');
    this.query.set('');
    this.onlyAnalysis.set(false);
  }
  browse(url: string) {
    this.clearFilters();
    this.hunt.set(url);
    this.setView('catalog');
  }

  readonly query = signal('');
  readonly activeView = signal<'research' | 'overview' | 'catalog' | 'import'>('research');
  readonly showNewItem = signal(false);

  readonly toast = signal('');
  readonly newItem = signal({
    title: '',
    type: 'Énigme',
    category: 'À définir',
    summary: '',
    tags: '',
  });
  readonly filteredItems = computed(() => {
    const search = this.query().toLowerCase().trim();
    return this.items().filter(
      (item) =>
        (!this.hunt() || this.hunt() === item.sourceUrl) &&
        (!this.onlyAnalysis() || !!item.principle) &&
        [item.title, item.category, item.updatedAt, item.summary, item.principle, ...item.tags]
          .join(' ')
          .toLowerCase()
          .includes(search),
    );
  });
  readonly classifiedCount = computed(
    () => this.items().filter((item) => item.status === 'Classé').length,
  );
  readonly pendingCount = computed(
    () => this.items().filter((item) => item.status !== 'Classé').length,
  );
  setView(view: 'research' | 'overview' | 'catalog' | 'import') {
    this.activeView.set(view);
  }
  updateDraft(field: string, value: string) {
    this.newItem.update((draft) => ({ ...draft, [field]: value }));
  }
  addItem() {
    const draft = this.newItem();
    if (!draft.title.trim()) return;
    if (
      !this.store.addManual([
        {
          id: crypto.randomUUID(),
          theme: this.store.theme(),
          title: draft.title.trim(),
          type: draft.type,
          category: draft.category,
          status: 'À analyser',
          summary: draft.summary || 'Aucun résumé pour le moment.',
          tags: draft.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
          updatedAt: 'À l’instant',
        },
      ])
    )
      return;
    this.clearFilters();
    this.showNewItem.set(false);
    this.newItem.set({ title: '', type: 'Énigme', category: 'À définir', summary: '', tags: '' });
    this.notify('Élément ajouté à l’inventaire');
  }
  importJson(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const uid = this.store.account(),
      theme = this.store.theme();
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (uid !== this.store.account() || theme !== this.store.theme()) return;
        const data = JSON.parse(String(reader.result));
        const incoming = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(incoming)) throw new Error('format');
        const normalized = incoming
          .filter((item) => !item.sourceUrl)
          .map(
            (item: Partial<CatalogItem>, index: number) =>
              ({
                theme: this.store.theme(),
                id: item.id || `import-${Date.now()}-${index}`,
                title: item.title || 'Sans titre',
                type: item.type || 'Autre',
                category: item.category || 'À définir',
                status: item.status || 'À analyser',
                summary: item.summary || '',
                tags: Array.isArray(item.tags) ? item.tags : [],
                updatedAt: 'Importé à l’instant',
              }) as CatalogItem,
          );
        if (!this.store.addManual(normalized)) return;
        this.notify(`${normalized.length} élément(s) importé(s)`);
        this.setView('catalog');
      } catch {
        this.notify('JSON invalide — vérifie le format exporté');
      }
    };
    reader.readAsText(file);
    input.value = '';
  }
  exportJson() {
    this.download(
      JSON.stringify(
        { version: 1, exportedAt: new Date().toISOString(), items: this.items() },
        null,
        2,
      ),
      'categorization-export.json',
      'application/json',
    );
    this.notify('Export JSON téléchargé');
  }
  exportMarkdown() {
    const markdown = `# Categorization — synthèse\n\nExporté le ${new Date().toLocaleDateString('fr-CA')}\n\n${this.items()
      .map(
        (item) =>
          `## ${item.title}\n\n- **Type :** ${item.type}\n- **Catégorie :** ${item.category}\n- **Statut :** ${item.status}\n- **Tags :** ${item.tags.join(', ') || '—'}\n\n${item.summary}\n\n${item.principle ?? ''}\n\n${item.url ?? ''} ${item.solutionUrl ?? ''}`,
      )
      .join('\n\n---\n\n')}`;
    this.download(markdown, 'categorization-synthese.md', 'text/markdown');
    this.notify('Synthèse Markdown téléchargée');
  }
  private download(content: string, name: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  notify(message: string) {
    this.toast.set(message);
    window.setTimeout(() => this.toast.set(''), 2800);
  }
  async signIn() {
    try {
      await this.firebase.signInWithGoogle();
      this.notify('Connexion Google réussie');
    } catch (error) {
      this.notify(
        'Connexion Google impossible. Vérifie le domaine autorisé et les fenêtres surgissantes.',
      );
    }
  }
}
