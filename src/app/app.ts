import { Research } from './research';
import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FirebaseService } from './firebase.service';

interface CatalogItem {
  id: string;
  title: string;
  type: string;
  category: string;
  status: 'À analyser' | 'En cours' | 'Classé';
  summary: string;
  tags: string[];
  updatedAt: string;
}

const DEMO_ITEMS: CatalogItem[] = [
  {
    id: '1',
    title: 'Le phare et les signaux',
    type: 'Énigme',
    category: 'Logique',
    status: 'Classé',
    summary:
      'Une séquence de signaux lumineux encode une instruction à l’aide d’un alphabet visuel.',
    tags: ['césar', 'observation', 'puzzle hunt'],
    updatedAt: 'Aujourd’hui',
  },
  {
    id: '2',
    title: 'La carte des constellations',
    type: 'Énigme',
    category: 'Géographie',
    status: 'En cours',
    summary:
      'Carte à superposer avec un ciel étoilé. Plusieurs lieux semblent pointer vers une même ville.',
    tags: ['carte', 'astronomie'],
    updatedAt: 'Hier',
  },
  {
    id: '3',
    title: 'Archive — équipe 2024',
    type: 'Document',
    category: 'Référence',
    status: 'À analyser',
    summary: 'Notes et captures à transformer en fiches structurées.',
    tags: ['archive', 'à extraire'],
    updatedAt: '12 juin',
  },
];

@Component({
  selector: 'app-root',
  imports: [Research, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor(readonly firebase: FirebaseService) {}
  readonly items = signal<CatalogItem[]>(DEMO_ITEMS);
  readonly query = signal('');
  readonly activeView = signal<'research' | 'overview' | 'catalog' | 'import'>('research');
  readonly showNewItem = signal(false);
  readonly showProfile = signal(false);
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
    return search
      ? this.items().filter((item) =>
          [item.title, item.category, item.summary, ...item.tags]
            .join(' ')
            .toLowerCase()
            .includes(search),
        )
      : this.items();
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
    this.items.update((items) => [
      {
        id: crypto.randomUUID(),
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
      ...items,
    ]);
    this.showNewItem.set(false);
    this.newItem.set({ title: '', type: 'Énigme', category: 'À définir', summary: '', tags: '' });
    this.notify('Élément ajouté à l’inventaire');
  }
  importJson(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const incoming = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(incoming)) throw new Error('format');
        const normalized = incoming.map(
          (item: Partial<CatalogItem>, index: number) =>
            ({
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
        this.items.update((items) => [...normalized, ...items]);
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
          `## ${item.title}\n\n- **Type :** ${item.type}\n- **Catégorie :** ${item.category}\n- **Statut :** ${item.status}\n- **Tags :** ${item.tags.join(', ') || '—'}\n\n${item.summary}`,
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
      this.notify(error instanceof Error ? error.message : 'Connexion impossible');
    }
  }
}
