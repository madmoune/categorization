# Categorization

Application Angular pour inventorier, catégoriser et synthétiser des informations avec un workflow IA manuel.

## Démarrer

```bash
npm install
npm start
```

## Recherche DOT

[Ouvrir l’application](https://madmoune.github.io/categorization/) · [Guide public pour DOT](https://madmoune.github.io/categorization/guide-dot.html)

Le guide est un fichier HTML statique dans `public/guide-dot.html`. DOT peut le lire sans exécuter Angular. Son URL figure aussi dans chaque demande JSON. Le guide ne donne accès à aucune donnée personnelle. En mode local, les fiches restent dans ce navigateur. Chaque compte Google dispose d’un espace Firestore distinct. Les écritures utilisent une transaction avec contrôle de révision. Recharge la page pour récupérer les changements d’un autre appareil. Le stockage d’un espace est limité à 900 000 octets de JSON dans cette version.

1. Dans **Recherche DOT**, copie la consigne et le lien une fois dans une conversation avec DOT. Écris ensuite « Découvre » ou joins une demande de découverte pour exclure les URL déjà vues.
2. Importe le JSON ou colle la réponse. Accepte les collections voulues. Envoie **Sélection pour DOT** pour traiter dix énigmes au maximum. Génère une nouvelle sélection après chaque import pour exclure les fiches déjà reçues.
3. Vérifie les corrigés, puis valide les fiches. Dans **Bibliothèque**, filtre par collection, catégorie ou mécanique. Exporte les principes pour ChatGPT ou le JSON des fiches visibles.
4. Pour harmoniser les termes, choisis **Reclasser avec DOT**. Importe ses propositions, décoche les changements à ignorer et confirme. Les décisions et le texte restent inchangés.

Le thème Puzzle hunt contient cinq archives publiques et 182 liens d’énigmes avec leurs corrigés. Les index proviennent des éditions [2019](https://2019.galacticpuzzlehunt.com/puzzles), [2020](https://2020.galacticpuzzlehunt.com/puzzles) et [2022](https://2022.galacticpuzzlehunt.com/puzzles) de Galactic Puzzle Hunt, de [Huntinality](https://2022.huntinality.com/puzzles) et de [MITMH Epilogue](https://epilogue.mitmh2024.com/puzzles). L’index regroupe les vues gauche et droite des jumelles et les deux entrées identiques Extreme Anagrams. Dix analyses publiques sont disponibles en aperçu. Pour tester, accepte une édition et ajoute ses analyses existantes. Chaque nouveau thème démarre vide.

## Firebase / connexion Google

Configuration Web du projet dans `src/app/firebase.config.ts`. Activer Google, autoriser le domaine GitHub Pages et publier les règles avec `firebase deploy --only firestore:rules --project categorization-aba57`. Chaque compte accède uniquement au document `workspaces/{uid}`.

## Fiches manuelles

1. Exporter les éléments en JSON.
2. Les faire analyser dans ChatGPT en demandant de respecter le format `{ "items": [...] }`.
3. Réimporter le JSON enrichi. Cette voie importe les fiches manuelles, les réponses DOT passent par Recherche DOT.
4. Exporter une synthèse Markdown quand le classement est prêt.

## GitHub Pages

GitHub Actions déploie le contenu de `dist/categorization/browser` à chaque push sur `main`. Pour vérifier localement, lancer `npm test -- --watch=false` puis `npm run build -- --base-href=/categorization/`.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.8.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
