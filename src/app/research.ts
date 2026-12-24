import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Analysis, Library, Source, assignment, creative, discovery, receive } from './exchange';

@Component({
  selector: 'app-research',
  imports: [FormsModule],
  templateUrl: './research.html',
  styleUrl: './research.scss',
})
export class Research {
  readonly key = 'categorization.research.v1';
  lib: Library = { sources: [], analyses: [] };
  type = 'Puzzle hunt';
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
  get visible() {
    return (this.step === 2 ? this.approved : this.lib.analyses).filter((a) =>
      [a.title, a.category, a.principle, ...a.mechanics]
        .join(' ')
        .toLowerCase()
        .includes(this.filter.toLowerCase()),
    );
  }
  name(url: string) {
    return this.lib.sources.find((s) => s.url === url)?.title;
  }
  hasResults(s: Source) {
    return this.lib.analyses.some((a) => a.sourceUrl === s.url);
  }
  go(step: number) {
    this.step = step;
    this.filter = '';
    this.edit = undefined;
    if (!this.locked) this.message = '';
  }
  save(next: Library) {
    if (this.locked) return false;
    try {
      localStorage.setItem(this.key, JSON.stringify(next));
      this.lib = next;
      this.message = '';
      return true;
    } catch {
      this.message = 'Enregistrement impossible. Vérifie l’espace disponible.';
      return false;
    }
  }
  decide(s: Source, decision: Source['decision']) {
    if (this.hasResults(s)) return;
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
    this.review(a, 'pending', { ...d, mechanics });
  }
  async read(input: HTMLInputElement, kind: 'sources' | 'analyses') {
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      const raw = await file.text();
      const next = receive(this.lib, raw, kind);
      const count = next[kind].length - this.lib[kind].length;
      if (this.save(next)) {
        this.go(kind === 'sources' ? 0 : 1);
        this.message = count + ' ajout(s). Les doublons ont été ignorés.';
      }
    } catch (e) {
      this.message = 'Import annulé. ' + (e instanceof Error ? e.message : 'Fichier illisible.');
    }
  }
  download(mode: number) {
    const content =
      mode === 2
        ? creative(this.lib)
        : JSON.stringify(mode === 0 ? discovery(this.type.trim(), this.lib) : this.job, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([content], { type: mode === 2 ? 'text/plain' : 'application/json' }),
    );
    a.download = ['recherche-dot.json', 'analyse-dot.json', 'creation-chatgpt.txt'][mode];
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
