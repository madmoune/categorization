# Categorization

Application Angular pour inventorier, catégoriser et synthétiser des informations avec un workflow IA manuel.

## Démarrer

```bash
npm install
npm start
```

## Recherche DOT

[Ouvrir l’application](https://madmoune.github.io/categorization/) · [Guide public pour DOT](https://madmoune.github.io/categorization/guide-dot.html)

Le guide est un fichier HTML statique dans `public/guide-dot.html`. DOT peut le lire sans exécuter Angular. Son URL figure aussi dans chaque demande JSON. Le guide ne donne accès à aucune donnée personnelle. La bibliothèque de recherche est conservée dans le stockage local de ce navigateur. L’inventaire de démonstration est indépendant et reste en mémoire.

1. Dans **Recherche DOT**, copie la consigne et le lien une fois dans une conversation avec DOT. Écris ensuite « Découvre » ou joins une demande de découverte pour exclure les URL déjà vues.
2. Importe le JSON ou colle la réponse. Accepte les collections voulues. Envoie **Sélection pour DOT** pour traiter dix énigmes au maximum. Génère une nouvelle sélection après chaque import pour exclure les fiches déjà reçues.
3. Vérifie les corrigés, puis valide les fiches. Dans **Bibliothèque**, filtre par collection, catégorie ou mécanique. Exporte les principes pour ChatGPT ou le JSON des fiches visibles.
4. Pour harmoniser les termes, choisis **Reclasser avec DOT**. Importe ses propositions, décoche les changements à ignorer et confirme. Les décisions et le texte restent inchangés.

Pour tester sans DOT, utilise **Essayer avec 5 archives**, accepte une édition puis charge ses exemples. Ces dix analyses sont un échantillon documentaire tiré de corrigés publics. Les exemples ne sont pas ajoutés par défaut.

## Firebase / connexion Google

Créer un projet dans [Firebase Console](https://console.firebase.google.com/), activer Authentication > Google et Firestore, puis remplacer les valeurs de `src/app/firebase.config.ts`. Publier ensuite `firestore.rules` depuis la console ou avec Firebase CLI. Les documents sont prévus pour être limités à `request.auth.uid`.

## Inventaire de démonstration

1. Exporter les éléments en JSON.
2. Les faire analyser dans ChatGPT en demandant de respecter le format `{ "items": [...] }`.
3. Réimporter le JSON enrichi.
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
