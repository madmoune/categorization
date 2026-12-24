import { Component, ChangeDetectorRef, inject, output } from '@angular/core';
import { JsonPipe } from '@angular/common';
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

import { LibraryStore } from './library';
import sampleAnalyses from '../../public/exemples/analyses.json';

@Component({
  selector: 'app-research',
  imports: [FormsModule, JsonPipe],
  templateUrl: './research.html',
  styleUrl: './research.scss',
})
export class Research {
  readonly store = inject(LibraryStore);
  readonly browse = output<string>();
  get lib() {
    return this.store.library();
  }
  get type() {
    return this.store.theme();
  }
  private readonly cd = inject(ChangeDetectorRef);
  readonly guide = guide;

  criterion = '';
  response = '';
  changes: Proposal[] = [];
  showPaste = false;
  sourceFilter = '';
  status: 'pending' | 'rejected' | 'all' = 'pending';
  step = 0;
  message = '';
  filter = '';
  edit?: Analysis;
  draft?: Analysis;
  tags = '';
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
  count(s: Source) {
    return this.store.entries().filter((e) => e.source.url === s.url).length;
  }
  get discoveryJob() {
    return discovery(this.type, this.lib);
  }
  examples(s: Source) {
    return sampleAnalyses.analyses.filter(
      (a) =>
        a.sourceUrl === s.url &&
        !this.lib.analyses.some((x) => x.sourceUrl === s.url && x.url === a.url),
    );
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
    this.message = '';
  }
  save(next: Library) {
    const ok = this.store.save(next);
    this.message = ok ? '' : this.store.error();
    return ok;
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
    const theme = this.type,
      account = this.store.account();
    input.value = '';
    try {
      const raw = await file.text();
      if (theme === this.type && account === this.store.account()) this.importResponse(raw);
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
