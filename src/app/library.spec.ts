import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { LibraryStore, storageKey } from './library';
import { FirebaseService } from './firebase.service';

describe('Espaces Firestore', () => {
  afterEach(() => localStorage.removeItem(storageKey));
  function setup() {
    const cloud = {
      watch: () => () => {},
      load: vi.fn(async () => ({ revision: 0, raw: null as string | null })),
      save: vi.fn(async (_id: string, _raw: string, _rev: number) => {}),
    };
    TestBed.overrideProvider(FirebaseService, { useValue: cloud });
    return { store: TestBed.inject(LibraryStore), cloud };
  }
  it('isole le compte du mode local et sérialise les sauvegardes', async () => {
    const { cloud, store } = setup();
    store.changeTheme('Local');
    await store.connect('a');
    expect(store.themes()).not.toContain('Local');
    store.changeTheme('Musées');
    store.changeTheme('Collections');
    await vi.waitFor(() => expect(store.dirty()).toBe(false));
    expect(cloud.save.mock.calls.map(([id, , rev]) => [id, rev])).toEqual([
      ['a', 0],
      ['a', 1],
    ]);
    expect(localStorage.getItem(storageKey)).not.toContain('Musées');
    await store.connect('b');
    expect(store.themes()).not.toContain('Musées');
    cloud.load.mockResolvedValueOnce({ raw: cloud.save.mock.calls[1][1], revision: 2 });
    await store.connect('a');
    expect(store.theme()).toBe('Collections');
    await store.connect(null);
    expect(store.theme()).toBe('Local');
  });
  it('ne remplace pas les choix enregistrés à la migration', () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        sources: [
          {
            url: 'https://2022.galacticpuzzlehunt.com/puzzles',
            type: 'Puzzle hunt',
            title: 'Mes archives',
            decision: 'rejected',
          },
        ],
        analyses: [],
      }),
    );
    const { store } = setup();
    expect(store.library().sources).toHaveLength(5);
    expect(store.library().sources[0].decision).toBe('rejected');
  });
  it('évite de réécrire un espace inaccessible ou modifié ailleurs', async () => {
    const { cloud, store } = setup();
    cloud.load.mockRejectedValueOnce(new Error('permission-denied'));
    await store.connect('a');
    expect(store.changeTheme('Autre')).toBe(false);
    expect(cloud.save).not.toHaveBeenCalled();
    await store.sync();
    cloud.save.mockRejectedValueOnce(new Error('conflict'));
    store.changeTheme('Autre');
    await vi.waitFor(() => expect(store.error()).toContain('autre appareil'));
    expect(store.dirty()).toBe(true);
  });
});
