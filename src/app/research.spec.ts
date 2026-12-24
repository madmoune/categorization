import { FirebaseService } from './firebase.service';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Research } from './research';
import { guide, assignment, creative, discovery, reclassification } from './exchange';
import suggestions from '../../public/exemples/suggestions.json';
import sample from '../../public/exemples/analyses.json';

describe('Parcours de recherche dans Angular', () => {
  beforeEach(() => {
    TestBed.overrideProvider(FirebaseService, {
      useValue: { watch: () => () => {}, user: () => null },
    });
    localStorage.removeItem('categorization.research.v1');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem('categorization.research.v1');
  });
  function open() {
    const fixture = TestBed.createComponent(Research);
    const ui = fixture.nativeElement as HTMLElement;
    const app = fixture.componentInstance;
    fixture.detectChanges();
    function click(label: string) {
      const button = Array.from(ui.querySelectorAll('button')).find((b) =>
        b.textContent.includes(label),
      );
      if (!button || button.disabled) throw Error('Bouton inaccessible : ' + label);
      button.click();
      fixture.detectChanges();
    }
    function paste(data: unknown) {
      click('Coller du JSON');
      const area = ui.querySelector('textarea')!;
      area.value = '\x60\x60\x60json\n' + JSON.stringify(data) + '\n\x60\x60\x60';
      area.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      click('Importer le texte');
    }
    return { app, fixture, ui, click, paste };
  }
  it('guide, sélection, approbation, filtre et reclassement avec comparaison', () => {
    const { ui, app, click, paste, fixture } = open();
    expect(ui.querySelector('a')?.getAttribute('href')).toBe('guide-dot.html');
    expect(ui.querySelectorAll('article')).toHaveLength(5);
    expect(app.store.entries()).toHaveLength(182);
    expect(app.store.entries().filter((e) => e.preview)).toHaveLength(10);
    expect(assignment(app.lib).selected).toHaveLength(0);
    click('Accepter');
    expect(assignment(app.lib).selected.map((s) => s.url)).toEqual([suggestions.sources[0].url]);
    click('Ajouter 3 analyses');
    expect(ui.querySelectorAll('article')).toHaveLength(3);
    expect(ui.querySelector('article a[href*="/solution/"]')?.getAttribute('href')).toBe(
      sample.analyses[0].solutionUrl,
    );
    click('Valider');
    click('Valider');
    click('Écarter');
    click('Bibliothèque');
    expect(ui.querySelectorAll('article')).toHaveLength(2);
    const input = ui.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'superposition';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(ui.querySelectorAll('article')).toHaveLength(1);
    const prompt = creative(app.selection);
    expect(prompt).toContain('Superposition');
    expect(prompt).not.toMatch(/Naval Conflict|Anagramme|https:/);
    const request = reclassification(app.selection, 'Par support');
    expect(request.items).toHaveLength(1);
    const { sourceUrl, url, category, mechanics } = request.items[0];
    const response = {
      version: 1,
      changes: [
        {
          sourceUrl,
          url,
          before: { category, mechanics },
          category: 'Grilles',
          mechanics,
          description: 'Remplacement interdit',
          decision: 'rejected',
        },
      ],
    };
    paste(response);
    expect(app.approved[0].category).toBe(category);
    expect(ui.textContent).toContain('Après');
    click('Appliquer');
    fixture.destroy();
    const restored = open();
    expect(restored.app.approved).toHaveLength(2);
    expect(restored.app.approved[0]).toMatchObject({
      category: 'Grilles',
      description: sample.analyses[0].description,
    });
    restored.paste(response);
    expect(restored.app.message).toContain('modifié depuis');
    expect(restored.app.changes).toHaveLength(0);
  });
  it('teste les dix analyses réelles, le refus d’un lot non autorisé et la reprise sans doublons', () => {
    const { app, click, paste } = open();
    paste(suggestions);
    click('Accepter');
    app.importResponse(JSON.stringify(sample));
    expect(app.message).toContain('non acceptée');
    expect(app.lib.analyses).toHaveLength(0);
    for (let i = 1; i < 5; i++) click('Accepter');
    paste(sample);
    expect(app.pending).toHaveLength(10);
    expect(app.job.selected.flatMap((s) => s.alreadyReceived)).toHaveLength(10);
    for (let i = 0; i < 10; i++) click('Valider');
    paste(sample);
    expect(app.approved).toHaveLength(10);
    expect(app.pending).toHaveLength(0);
    expect(discovery('Puzzle hunt', app.lib).seen).toHaveLength(5);
    for (const job of [app.job, discovery('Puzzle hunt', app.lib), reclassification(app.lib, '')]) {
      expect(job.guide).toBe(guide);
    }
  });
  it('permet de refuser une proposition et protège les décisions', async () => {
    const { app, click, paste, ui, fixture } = open();
    click('Accepter');
    click('Ajouter 3');
    click('Valider');
    click('Valider');
    paste({
      version: 1,
      changes: app.approved.map(({ sourceUrl, url, category, mechanics }) => ({
        sourceUrl,
        url,
        before: { category, mechanics },
        category: 'Nouvelle',
        mechanics,
      })),
    });
    await fixture.whenStable();
    const check = ui.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    expect(check.checked).toBe(true);
    check.click();
    fixture.detectChanges();
    expect(app.selectedCount).toBe(1);
    click('Appliquer (1)');
    expect(app.approved.map((a) => a.category)).toEqual(['Logique', 'Nouvelle']);
  });
  it('rejette les liens de corrigé mal formés et les fichiers ambigus', () => {
    const { app, click } = open();
    click('Accepter');
    app.importResponse(
      JSON.stringify({
        version: 1,
        analyses: [{ ...sample.analyses[0], solutionUrl: 'javascript:void(0)' }],
      }),
    );
    expect(app.message).toContain('invalide');
    app.importResponse(JSON.stringify({ ...suggestions, analyses: [] }));
    expect(app.message).toContain('Import annulé');
    expect(app.lib.analyses).toHaveLength(0);
  });
});
