import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Analysis,
  Library,
  Source,
  assignment,
  creative,
  discovery,
  receive,
  guide,
  reclassification,
  parseResponse,
  proposals,
  Proposal,
  applyProposals,
} from './exchange';

import sampleSources from '../../public/exemples/suggestions.json';
import sampleAnalyses from '../../public/exemples/analyses.json';

@Component({
  selector: 'app-research',
  imports: [FormsModule],
  templateUrl: './research.html',
  styleUrl: './research.scss',
})
export class Research {
  readonly key = 'categorization.research.v1';
  lib: Library = { sources: [], analyses: [] };
  private readonly cd = inject(ChangeDetectorRef);
  readonly guide = guide;
  type = 'Puzzle hunt';
  criterion = '';
  response = '';
  changes: Proposal[] = [];
  showPaste = false;
  sourceFilter = '';
  status: 'pending' | 'rejected' | 'all' = 'pending';
  private saved: string | null = null;
  step = 0;
  message = '';
  locked = false;
  filter = '';
  edit?: Analysis;
  draft?: Analysis;
  tags = '';
  constructor() {
    try {
      const saved = localStorage.getItem(this.key);
      this.saved = saved;
      if (saved) this.lib = JSON.parse(saved);
    } catch {
      this.locked = true;
      this.message = 'Stockage local inaccessible. Écriture suspendue.';
    }
  }
  get job() {
    return assignment(this.lib);
  }
  get approved() {
    return this.lib.analyses.filter((a) => a.decision === 'approved');
  }
  get pending() {
    return this.lib.analyses.filter((a) => a.decision === 'pending');
  }
  get selectedCount() {
    return this.changes.filter((c) => c.selected).length;
  }
  get visible() {
    return (this.step === 2 ? this.approved : this.lib.analyses).filter(
      (a) =>
        (!this.sourceFilter || a.sourceUrl === this.sourceFilter) &&
        (this.step === 2 || this.status === 'all' || a.decision === this.status) &&
        [a.title, a.category, a.principle, ...a.mechanics]
          .join(' ')
          .toLowerCase()
          .includes(this.filter.toLowerCase()),
    );
  }
  get selection(): Library {
    return { sources: this.lib.sources, analyses: this.visible };
  }
  get samples() {
    return sampleSources.sources.filter((s) => !this.lib.sources.some((x) => x.url === s.url));
  }
  examples(s: Source) {
    return sampleAnalyses.analyses.filter(
      (a) =>
        a.sourceUrl === s.url &&
        !this.lib.analyses.some((x) => x.sourceUrl === s.url && x.url === a.url),
    );
  }
  addExamples() {
    this.importResponse(JSON.stringify(sampleSources));
  }
  loadAnalyses(s: Source) {
    this.importResponse(JSON.stringify({ version: 1, analyses: this.examples(s) }));
    this.sourceFilter = s.url;
  }
  name(url: string) {
    return this.lib.sources.find((s) => s.url === url)?.title;
  }
  hasResults(s: Source) {
    return this.lib.analyses.some((a) => a.sourceUrl === s.url);
  }
  go(step: number, url = '') {
    this.sourceFilter = url;
    this.status = url ? 'all' : 'pending';
    this.step = step;
    this.filter = '';
    this.edit = undefined;
    if (!this.locked) this.message = '';
  }
  save(next: Library) {
    if (this.locked) return false;
    try {
      if (localStorage.getItem(this.key) !== this.saved) {
        this.message =
          'Les données ont changé dans une autre fenêtre. Recharge la page avant de continuer.';
        return false;
      }
      const raw = JSON.stringify(next);
      localStorage.setItem(this.key, raw);
      this.saved = raw;
      this.lib = next;
      this.message = '';
      return true;
    } catch {
      this.message = 'Enregistrement impossible. Vérifie l’espace disponible.';
      return false;
    }
  }
  decide(s: Source, decision: Source['decision']) {
    this.save({
      ...this.lib,
      sources: this.lib.sources.map((x) => (x === s ? { ...x, decision } : x)),
    });
  }
  review(a: Analysis, decision: Analysis['decision'], value = a) {
    if (
      this.save({
        ...this.lib,
        analyses: this.lib.analyses.map((x) => (x === a ? { ...value, decision } : x)),
      })
    )
      this.edit = undefined;
  }
  start(a: Analysis) {
    this.edit = a;
    this.draft = { ...a };
    this.tags = a.mechanics.join(', ');
  }
  correct(a: Analysis, d: Analysis) {
    const mechanics = this.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (!mechanics.length || ![d.category, d.description, d.principle].every((t) => t.trim())) {
      this.message = 'Complète tous les champs.';
      return;
    }
    this.review(a, a.decision, {
      ...d,
      category: d.category.trim(),
      mechanics: [...new Set(mechanics)],
    });
  }
  async read(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      this.importResponse(await file.text());
    } catch {
      this.message = 'Fichier illisible.';
    } finally {
      this.cd.markForCheck();
    }
  }
  importResponse(raw: string) {
    if (this.changes.length) {
      this.message = 'Termine la comparaison du classement avant un autre import.';
      return;
    }
    try {
      const data = parseResponse(raw);
      if (data.changes) {
        this.changes = proposals(this.lib, data.changes);
        this.go(2);
        this.message = this.changes.length
          ? 'Vérifie les changements proposés.'
          : 'Aucun changement proposé.';
      } else {
        const kind = data.sources ? 'sources' : 'analyses';
        const next = receive(this.lib, raw, kind);
        const count = next[kind].length - this.lib[kind].length;
        if (!this.save(next)) return;
        this.go(kind === 'sources' ? 0 : 1);
        this.message =
          count + ' ajout(s) · ' + (data[kind].length - count) + ' doublon(s) ignoré(s).';
      }
      this.response = '';
      this.showPaste = false;
    } catch (e) {
      this.message = 'Import annulé. ' + (e instanceof Error ? e.message : 'Format incorrect.');
    }
  }
  apply() {
    try {
      if (this.save(applyProposals(this.lib, this.changes))) {
        this.message = this.selectedCount + ' fiche(s) reclassée(s).';
        this.changes = [];
        this.filter = '';
      }
    } catch (e) {
      this.message = e instanceof Error ? e.message : 'Reclassement impossible.';
    }
  }
  async copyGuide() {
    try {
      await navigator.clipboard.writeText(
        'Pour mes missions Categorization, consulte ' +
          guide +
          ' avant chaque lot. Quand je dis « Découvre », propose cinq nouvelles éditions de puzzle hunts. Attends ma sélection. Si je joins un fichier de mission, exécute uniquement sa phase.',
      );
      this.message = 'Consigne et lien copiés. Colle-les une fois dans ta conversation avec DOT.';
    } catch {
      this.message = 'Copie ce lien dans DOT : ' + guide;
    }
    this.cd.markForCheck();
  }
  download(mode: 'discover' | 'analyse' | 'create' | 'classify' | 'export') {
    const filenames = {
      discover: 'recherche-dot.json',
      analyse: 'analyse-dot.json',
      create: 'creation-chatgpt.txt',
      classify: 'reclassement-dot.json',
      export: 'bibliotheque.json',
    };
    const content =
      mode === 'create'
        ? creative(this.selection)
        : JSON.stringify(
            mode === 'discover'
              ? discovery(this.type.trim(), this.lib)
              : mode === 'analyse'
                ? this.job
                : mode === 'classify'
                  ? reclassification(this.selection, this.criterion)
                  : { version: 1, analyses: this.visible },
            null,
            2,
          );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([content], {
        type: mode === 'create' ? 'text/plain;charset=utf-8' : 'application/json',
      }),
    );
    a.download = filenames[mode];
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
