import { assignment, creative, receive, discovery, Library } from './exchange';
import { describe, it, expect } from 'vitest';
const url = 'https://example.org/';
const list = JSON.stringify({
  version: 1,
  sources: [{ type: 'Hunt', title: 'A', description: 'Présentation', url }],
});
const response = JSON.stringify({
  version: 1,
  analyses: [
    {
      url: url + 'p',
      sourceUrl: url,
      title: 'Spoiler',
      description: 'Solution',
      category: 'Lettres',
      mechanics: ['Indexation'],
      principle: 'Extraire par position',
      evidence: 'Notes',
      decision: 'approved',
    },
  ],
});
function init(): Library {
  return receive({ sources: [], analyses: [] }, list, 'sources');
}
describe('DOT', () => {
  it('exclut les suggestions déjà reçues et limite la sélection', () => {
    const lib = init();
    expect(discovery('Hunt', lib).seen).toEqual([url]);
    expect(receive(lib, list, 'sources').sources).toHaveLength(1);
    expect(assignment(lib).selected).toHaveLength(0);
    expect(() => receive(lib, response, 'analyses')).toThrow();
    lib.sources[0].decision = 'rejected';
    expect(() => receive(lib, response, 'analyses')).toThrow();
  });
  it('exige une validation humaine et conserve la décision au réimport', () => {
    const lib = init();
    lib.sources[0].decision = 'accepted';
    expect(assignment(lib).selected).toHaveLength(1);
    const result = receive(lib, response, 'analyses');
    expect(creative(result)).not.toContain('Indexation');
    result.analyses[0].decision = 'approved';
    const again = receive(result, response, 'analyses');
    expect(again.analyses).toHaveLength(1);
    expect(creative(again)).toContain('Indexation');
    expect(creative(again)).not.toContain('Spoiler');
  });
  it('refuse les liens non web', () =>
    expect(() => receive(init(), list.replace(url, 'javascript:void(0)'), 'sources')).toThrow());
  it('accepte un index seulement pour les hunts sélectionnés', () => {
    const lib = init();
    const puzzle = { sourceUrl: url, url: url + 'q', title: 'Autre' };
    const data = JSON.stringify({ ...JSON.parse(response), puzzles: [puzzle, puzzle] });
    expect(() => receive(lib, data, 'analyses')).toThrow();
    lib.sources[0].decision = 'accepted';
    const result = receive(lib, data, 'analyses');
    expect(result.sources[0].puzzles).toHaveLength(1);
    expect(lib.sources[0].puzzles).toBeUndefined();
  });
});
