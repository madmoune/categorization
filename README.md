# Categorization

Application Angular pour inventorier, catégoriser et synthétiser des informations avec un workflow IA manuel.

## Démarrer

```bash
npm install
npm start
```

La première version fonctionne en mode démo local. Les données sont en mémoire dans le navigateur pour permettre de tester l’UX immédiatement.

## Firebase / connexion Google

Créer un projet dans [Firebase Console](https://console.firebase.google.com/), activer Authentication > Google et Firestore, puis remplacer les valeurs de `src/app/firebase.config.ts`. Publier ensuite `firestore.rules` depuis la console ou avec Firebase CLI. Les documents sont prévus pour être limités à `request.auth.uid`.

## Workflow IA

1. Exporter les éléments en JSON.
2. Les faire analyser dans ChatGPT en demandant de respecter le format `{ "items": [...] }`.
3. Réimporter le JSON enrichi.
4. Exporter une synthèse Markdown quand le classement est prêt.

## GitHub Pages

Le script `npm run deploy` construit l’application avec `/categorization/` comme base URL et publie le dossier de build sur la branche `gh-pages`.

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
