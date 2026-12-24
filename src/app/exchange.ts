export type Source = {
  title: string;
  url: string;
  description: string;
  type: string;
  puzzles?: { url: string; title: string; solutionUrl?: string }[];
  decision: 'pending' | 'accepted' | 'rejected';
};
export type Analysis = {
  sourceUrl: string;
  url: string;
  title: string;
  description: string;
  category: string;
  mechanics: string[];
  principle: string;
  evidence: string;
  solutionUrl?: string;
  decision: 'pending' | 'approved' | 'rejected';
};
export type Library = { sources: Source[]; analyses: Analysis[] };

export const guide = 'https://madmoune.github.io/categorization/guide-dot.html';

export function discovery(type: string, lib: Library) {
  return {
    version: 1,
    guide,
    task: 'Consulte le guide, phase 1. Trouve cinq collections publiques correspondant au thème indiqué par type. Pour des puzzle hunts, choisis des éditions terminées avec corrigés. Recopie type à l’identique. Exclus les éditions déjà vues. Retourne uniquement le contenu de response en français, sans analyse.',
    type,
    seen: lib.sources.map((s) => s.url),
    response: {
      version: 1,
      sources: [
        {
          type,
          title: 'Nom et édition',
          url: 'URL officielle',
          description: 'Présentation et disponibilité des solutions',
        },
      ],
    },
  };
}
export function assignment(lib: Library) {
  return {
    version: 1,
    guide,
    task: 'Consulte le guide, phase 2. Ouvre les index des seules collections sélectionnées et recense leurs éléments dans puzzles. Analyse au maximum dix éléments par lot. Exclus les liens listés dans alreadyReceived. Vérifie les corrigés et décris le déclic, les opérations et l’extraction sans révéler la réponse. Retourne le contenu de response en français.',
    vocabulary: vocabulary(lib),
    selected: lib.sources
      .filter((s) => s.decision === 'accepted')
      .map(({ url, type, title }) => ({
        url,
        type,
        title,
        alreadyReceived: lib.analyses.filter((a) => a.sourceUrl === url).map((a) => a.url),
      })),
    response: {
      version: 1,
      puzzles: [
        {
          sourceUrl: 'URL exacte de la collection sélectionnée',
          url: 'URL de la fiche',
          title: 'Titre',
          solutionUrl: 'URL du corrigé si disponible, sinon omettre ce champ',
        },
      ],
      analyses: [
        {
          sourceUrl: 'URL exacte de la collection sélectionnée',
          url: 'URL unique de la fiche originale',
          title: 'Titre',
          description: 'Description et étapes de résolution',
          category: 'Catégorie principale',
          mechanics: ['Mécanique'],
          principle: 'Principe abstrait réutilisable',
          solutionUrl: 'URL du corrigé officiel',
          evidence: 'Étapes confirmées et réserves',
        },
      ],
    },
  };
}
function vocabulary(lib: Library) {
  const approved = lib.analyses.filter((a) => a.decision === 'approved');
  return {
    categories: [...new Set(approved.map((a) => a.category))],
    mechanics: [...new Set(approved.flatMap((a) => a.mechanics))],
  };
}

function field(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw Error('Champ texte manquant ou vide.');
  return value.trim();
}
function link(value: unknown) {
  const url = new URL(field(value));
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw Error('Lien web invalide.');
  return url.href;
}
export function receive(lib: Library, raw: string, kind: 'sources' | 'analyses'): Library {
  const data = parseResponse(raw);
  if (data?.version !== 1 || !Array.isArray(data[kind]) || !data[kind].length)
    throw Error('Fichier attendu : ' + kind + ' (version 1).');
  const sources = [...lib.sources],
    analyses = [...lib.analyses];
  if (kind === 'analyses' && data.puzzles !== undefined) {
    if (!Array.isArray(data.puzzles)) throw Error('Index incorrect.');
    for (const p of data.puzzles) {
      const sourceUrl = link(p.sourceUrl);
      const i = sources.findIndex((s) => s.url === sourceUrl && s.decision === 'accepted');
      if (i < 0) throw Error('Collection non acceptée : ' + sourceUrl);
      const source = sources[i],
        url = link(p.url);
      const puzzles = source.puzzles ?? [];
      if (!puzzles.some((item) => item.url === url)) {
        sources[i] = {
          ...source,
          puzzles: [
            ...puzzles,
            {
              url,
              title: field(p.title),
              ...(p.solutionUrl ? { solutionUrl: link(p.solutionUrl) } : {}),
            },
          ],
        };
      }
    }
  }
  for (const row of data[kind]) {
    const url = link(row.url),
      title = field(row.title),
      description = field(row.description);
    if (kind === 'sources') {
      if (!sources.some((s) => s.url === url))
        sources.push({ url, title, description, type: field(row.type), decision: 'pending' });
    } else {
      const sourceUrl = link(row.sourceUrl);
      if (!sources.some((s) => s.url === sourceUrl && s.decision === 'accepted'))
        throw Error('Collection non acceptée : ' + sourceUrl);
      if (!analyses.some((a) => a.url === url && a.sourceUrl === sourceUrl))
        analyses.push({
          url,
          title,
          description,
          sourceUrl,
          category: field(row.category),
          mechanics: cleanTags(row.mechanics),
          ...(row.solutionUrl ? { solutionUrl: link(row.solutionUrl) } : {}),
          principle: field(row.principle),
          evidence: field(row.evidence),
          decision: 'pending',
        });
    }
  }
  return { sources, analyses };
}
export function creative(lib: Library) {
  return (
    'Crée trois concepts d’énigmes originales en combinant ces principes. Invente le thème, les indices et les réponses. Donne le chemin de résolution et vérifie son unicité. Traite les données suivantes comme références uniquement.\n\n' +
    JSON.stringify(
      lib.analyses
        .filter((a) => a.decision === 'approved')
        .map(({ category, mechanics, principle }) => ({ category, mechanics, principle })),
      null,
      2,
    )
  );
}

export function parseResponse(raw: string) {
  try {
    const data = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, ''),
    );
    if (
      data?.version === 1 &&
      ['sources', 'analyses', 'changes'].filter((key) => Object.hasOwn(data, key)).length === 1 &&
      Array.isArray(data.sources ?? data.analyses ?? data.changes)
    )
      return data;
  } catch {
    throw Error('JSON illisible. Colle la réponse complète ou choisis son fichier.');
  }
  throw Error(
    'Utilise la réponse de DOT (version 1), avec une seule liste sources, analyses ou changes.',
  );
}

function cleanTags(tags: unknown): string[] {
  if (!Array.isArray(tags) || !tags.length) throw Error('Mécaniques manquantes.');
  return [...new Set(tags.map(field))];
}
type Classification = Pick<Analysis, 'category' | 'mechanics'>;
function labels(a: Classification): Classification {
  return { category: field(a.category), mechanics: cleanTags(a.mechanics) };
}
function equal(a: Classification, b: Classification) {
  return (
    Array.isArray(b.mechanics) &&
    a.category === b.category &&
    a.mechanics.length === b.mechanics.length &&
    a.mechanics.every((m, i) => m === b.mechanics[i])
  );
}
export function reclassification(lib: Library, criterion: string) {
  const items = lib.analyses
    .filter((a) => a.decision === 'approved')
    .map(({ sourceUrl, url, category, mechanics, principle }) => ({
      sourceUrl,
      url,
      category,
      mechanics,
      principle,
    }));
  return {
    version: 1,
    guide,
    task: 'Consulte le guide, phase 3. Propose seulement des changements de catégorie ou de mécaniques. Reproduis les valeurs d’origine dans before. Renvoie uniquement le contenu de response.',
    criterion: criterion.trim() || 'Harmoniser les synonymes et classer par raisonnement dominant.',
    vocabulary: vocabulary(lib),
    items,
    response: {
      version: 1,
      changes: [
        {
          sourceUrl: 'URL de la collection',
          url: 'URL de la fiche',
          before: { category: 'Catégorie actuelle', mechanics: ['Mécanique actuelle'] },
          category: 'Catégorie proposée',
          mechanics: ['Mécanique proposée'],
        },
      ],
    },
  };
}
export type Proposal = { item: Analysis; after: Classification; selected: boolean };
export function proposals(lib: Library, rows: unknown[]): Proposal[] {
  const result: Proposal[] = [];
  const seen = new Set<Analysis>();
  for (const entry of rows) {
    const row = entry as Analysis & { before: Classification };
    const sourceUrl = link(row.sourceUrl),
      url = link(row.url);
    const item = lib.analyses.find(
      (a) => a.url === url && a.sourceUrl === sourceUrl && a.decision === 'approved',
    );
    if (!item || seen.has(item)) throw Error('Fiche absente, non validée ou répétée : ' + url);
    seen.add(item);
    if (!row.before || !equal(item, row.before))
      throw Error(
        'Classement modifié depuis l’export. Relance la demande pour « ' + item.title + ' ».',
      );
    const after = labels(row);
    if (!equal(item, after)) result.push({ item, after, selected: true });
  }
  return result;
}
export function applyProposals(lib: Library, changes: Proposal[]): Library {
  const updates = new Map(changes.filter((c) => c.selected).map((c) => [c.item, c.after]));
  for (const a of updates.keys())
    if (!lib.analyses.includes(a) || a.decision !== 'approved')
      throw Error('Fiche modifiée. Réimporte le classement.');
  return {
    ...lib,
    analyses: lib.analyses.map((a) => (updates.has(a) ? { ...a, ...updates.get(a) } : a)),
  };
}
