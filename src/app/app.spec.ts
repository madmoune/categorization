import { FirebaseService } from './firebase.service';
import { TestBed } from '@angular/core/testing';
import { afterEach } from 'vitest';
import { storageKey } from './library';
import { App } from './app';

describe('App', () => {
  afterEach(() => localStorage.removeItem(storageKey));
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: FirebaseService, useValue: { watch: () => () => {}, user: () => null } },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Puzzle hunt');
  });
  it('affiche l’index, filtre par hunt et isole les thèmes', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const app = fixture.componentInstance,
      ui = fixture.nativeElement as HTMLElement;
    expect(app.items().length).toBe(182);
    expect(app.analyzed()).toBe(10);
    ui.querySelector<HTMLButtonElement>('app-research article button')!.click();
    fixture.detectChanges();
    expect(ui.querySelectorAll('.catalog-row')).toHaveLength(42);
    expect(ui.textContent).toContain('Naval Conflict');
    app.clearFilters();
    app.onlyAnalysis.set(true);
    fixture.detectChanges();
    expect(ui.querySelectorAll('.catalog-row')).toHaveLength(10);
    app.switchTheme('Jeux');
    fixture.detectChanges();
    expect(app.items()).toHaveLength(0);
    expect(app.store.library().sources).toHaveLength(0);
    app.switchTheme('Puzzle hunt');
    fixture.detectChanges();
    expect(app.items()).toHaveLength(182);
  });
});
