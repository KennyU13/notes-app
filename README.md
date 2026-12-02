# Notes App

Application de gestion de notes personnelles en monorepo :

- `backend/` : API REST NestJS, PostgreSQL, Prisma, JWT, Swagger.
- `frontend/` : React 18, Vite, TypeScript, Tailwind CSS, Zustand.
- `docker-compose.yml` : environnement local complet.

## Capture demo

![Capture demo Notes App en theme clair](docs/captures/demo-notes-app-light-notes.png)

## Demarrage rapide

```bash
docker-compose up --build
```

Au demarrage Docker, le backend attend que PostgreSQL soit pret, applique les migrations Prisma, puis lance le seed local si `SEED_DEMO_DATA=true`.

Compte demo cree en local :

- Email : `demo@notes.local`
- Mot de passe : `password123`

## Données de test

Le compte `demo@notes.local` (`password123`) reçoit les données de démonstration techniques au démarrage local.

Pour ajouter à un compte existant un jeu fictif de 18 notes professionnelles sur le marketing culinaire :

```bash
docker compose exec -T -e SEED_TEST_USER_EMAIL=adresse@exemple.com backend npm run db:seed:user
```

Le script crée cinq catégories (`Marketing`, `Clients`, `Contenu`, `Recettes`, `Organisation`), des tags et un brief joint. Il inclut 16 notes actives, une archive et une note dans la corbeille. Il remplace uniquement les anciens titres du jeu de test technique, conserve le profil du compte et ne crée pas de doublons s'il est relancé.

Les noms de marque, les budgets et les objectifs de campagne sont fictifs. Ils servent à tester des cas d'utilisation réalistes.

## Export

Depuis **Toutes les notes**, ouvrez **Exporter** pour voir le nombre de notes, choisir le format et vérifier le nom du fichier avant le téléchargement. Le PDF comprend un sommaire paginé et regroupe les notes par catégorie ; Markdown fournit un texte modifiable et JSON des données structurées. L'export comprend toutes les notes hors corbeille, y compris les archives, même si des filtres sont actifs à l'écran. Les pièces jointes sont listées par nom ; leurs fichiers ne sont pas intégrés à ces exports.

Services disponibles :

- Frontend : http://localhost:2000
- Backend : http://localhost:3001
- Swagger : http://localhost:3001/documentation
- PostgreSQL : localhost:5433

Fonctionnalites principales :

- Gestion des notes, favoris, archives, categories et tags.
- Page detail categorie avec nombre de notes et liste associee.
- Recherche avancee combinant mot-cle, categorie, tag, favori et archive.
- Tri des notes par date, titre, favoris, couleur ou categorie, avec notes epinglees en haut.
- Corbeille avec restauration avant suppression definitive.
- Pieces jointes et images ajoutees aux notes.
- Export des notes en JSON, Markdown ou PDF.
- Securite renforcee : Helmet, refresh token hashe, limitation des tentatives de connexion et logs d'audit.
- Tableau de bord avec statistiques, notes recentes et repartition par categorie.
- Profil modifiable avec photo, email, nom, activité professionnelle, accroche et atouts.

## Tests

```bash
cd backend
npm test

cd ../frontend
npm test
npm run test:e2e
```

Les tests end-to-end Playwright supposent que l'application Docker tourne sur `http://localhost:2000` et que l'API est disponible sur `http://localhost:3001`.

## Production

```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

Avant une vraie mise en production, remplacez `JWT_SECRET` et les identifiants PostgreSQL.

## Deploiement Render

Le depot contient un fichier `render.yaml` pour deployer l'application avec Render Blueprints :

- `notes-app-db` : base PostgreSQL.
- `notes-app-api` : backend NestJS avec Prisma.
- `notes-app-frontend-kennyu13` : frontend React/Vite statique gere par le Blueprint.
- `notes-app` : site statique cree separement pour l'adresse publique courte.

Depuis Render :

1. Creez un nouveau Blueprint.
2. Connectez ce depot GitHub.
3. Selectionnez `render.yaml`.
4. Lancez la creation des services.

URLs prevues :

- Frontend principal : `https://notes-app.onrender.com`
- Frontend du Blueprint : `https://notes-app-frontend-kennyu13.onrender.com`
- API : `https://notes-app-api-o6oe.onrender.com`
- Swagger : `https://notes-app-api-o6oe.onrender.com/documentation`

Si Render vous demande de changer un nom de service deja pris, mettez aussi a jour `FRONTEND_URL` cote API et `VITE_API_URL` cote frontend.

## Reset BDD

```bash
docker-compose down -v
docker-compose up -d --build
```

## Base de donnees

Commandes utiles :

```bash
docker compose exec backend npm run db:setup
docker compose exec -e SEED_DEMO_DATA=true backend npm run db:seed
```

`db:setup` execute les migrations puis le seed. En production, gardez `SEED_DEMO_DATA` absent ou a `false`.
