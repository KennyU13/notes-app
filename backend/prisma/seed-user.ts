import { mkdir, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type Exemple = {
  titre: string;
  contenu: string;
  categorie: string;
  tags: string[];
  ageJours: number;
  estFavorite?: boolean;
  estEpinglee?: boolean;
  estArchivee?: boolean;
  estSupprimee?: boolean;
};

const categories = [
  { nom: 'Marketing', couleur: '#4f46e5', icone: 'ChartBar' },
  { nom: 'Clients', couleur: '#d97706', icone: 'Briefcase' },
  { nom: 'Contenu', couleur: '#0891b2', icone: 'Pencil' },
  { nom: 'Recettes', couleur: '#16a34a', icone: 'Book' },
  { nom: 'Organisation', couleur: '#9333ea', icone: 'Calendar' }
];

const anciensTitres = [
  'Bienvenue dans Notes App', 'Finaliser la gestion des exceptions', 'Tester le parcours Playwright',
  'Organiser les ports Docker', 'Preparer les donnees de demonstration', 'Préparation API Notes',
  'Plan de révision TypeScript', 'Idées personnelles', 'Exercices TypeScript pour vendredi',
  'Compte rendu — réunion produit', 'Liste de tâches de la semaine', 'Article à relire sur React',
  'Préparer une présentation claire et concise de la nouvelle interface de Notes App',
  'Questions pour le prochain entretien', 'Recette de démonstration', 'Journal de lecture',
  'Ancien compte rendu archivé', 'Brouillon à restaurer depuis la corbeille'
];

const exemples: Exemple[] = [
  {
    titre: 'Brief client — Atelier Moka', categorie: 'Clients', tags: ['atelier-moka', 'brief', 'brunch'], ageJours: 12, estEpinglee: true, estFavorite: true,
    contenu: '## Contexte\nAtelier Moka, café de quartier, prépare une nouvelle carte brunch pour janvier.\n\n## Objectif\nFaire connaître la carte et générer des réservations le week-end.\n\n## Public\nActifs de 25 à 40 ans, à moins de 20 minutes du café.\n\n## Livrables\n- [ ] 4 vidéos courtes\n- [ ] 8 photos de plats et de l’équipe\n- [ ] 2 newsletters\n- [ ] Page de réservation avec suivi des clics\n\nBudget média indicatif : 450 € sur quatre semaines. Les chiffres servent à la démonstration.'
  },
  {
    titre: 'Plan de lancement — brunch janvier 2027', categorie: 'Marketing', tags: ['campagne', 'brunch', 'atelier-moka'], ageJours: 8, estEpinglee: true,
    contenu: '## Objectifs mesurables\n- 120 clics vers la réservation pendant les deux premières semaines\n- 30 réservations attribuées à la campagne\n- Taux d’ouverture newsletter visé : 35 %\n\n## Déroulé\n- Semaine 1 : photos, page de réservation, annonce aux abonnés.\n- Semaine 2 : deux vidéos des plats phares et publicité locale.\n- Semaine 3 : avis clients et rappel des places disponibles.\n- Semaine 4 : bilan, coût par réservation et recommandations.\n\nVérifier les résultats chaque lundi ; ajuster le budget seulement après une semaine complète de données.'
  },
  {
    titre: 'Calendrier éditorial — décembre 2026', categorie: 'Contenu', tags: ['calendrier', 'instagram', 'newsletter'], ageJours: 7, estFavorite: true,
    contenu: '## Semaine du 7 décembre\n- Mardi : coulisses de la préparation du brunch.\n- Jeudi : recette minute, granola maison.\n- Samedi : portrait de la cheffe et question en story.\n\n## Semaine du 14 décembre\n- Mardi : carrousel « 3 idées pour un brunch de saison ».\n- Jeudi : vidéo de dressage d’une assiette.\n- Dimanche : newsletter avec ouverture des réservations.\n\nPour chaque publication : accroche claire, sous-titres, texte alternatif et lien de réservation.'
  },
  {
    titre: 'Tableau de bord — campagne brunch', categorie: 'Marketing', tags: ['indicateurs', 'campagne'], ageJours: 5,
    contenu: '## Suivi hebdomadaire\n| Indicateur | Cible | Résultat |\n| --- | ---: | ---: |\n| Clics vers réservation | 120 | À renseigner |\n| Réservations attribuées | 30 | À renseigner |\n| Coût par réservation | ≤ 15 € | À renseigner |\n| Ouverture newsletter | 35 % | À renseigner |\n\nSource : liens suivis, outil de réservation et statistiques de la newsletter. Ne pas additionner des utilisateurs et des sessions.'
  },
  {
    titre: 'Réunion client — Atelier Moka', categorie: 'Clients', tags: ['atelier-moka', 'reunion'], ageJours: 4,
    contenu: '## Décisions\nLe brunch mettra en avant deux options végétariennes et un dessert de saison. Le ton doit être chaleureux, précis et sans promesse exagérée.\n\n## À faire\n- [x] Valider les trois plats à photographier\n- [ ] Confirmer l’heure du shooting avec la cheffe\n- [ ] Recevoir les tarifs définitifs\n- [ ] Faire relire les textes avant publication\n\nProchain point : après réception des visuels.'
  },
  {
    titre: 'Newsletter — ouverture des réservations', categorie: 'Contenu', tags: ['email', 'brunch', 'redaction'], ageJours: 3,
    contenu: '## Objet proposé\nVotre prochain brunch a une date.\n\n## Pré-en-tête\nLa nouvelle carte arrive en janvier chez Atelier Moka.\n\n## Corps\nBonjour,\n\nUne carte imaginée autour de produits de saison, de plats préparés sur place et d’un moment à partager. Découvrez les premières assiettes et choisissez votre créneau.\n\n**Bouton :** Réserver une table\n\nAjouter l’adresse, les horaires, le lien de désinscription et une version accessible en texte brut avant envoi.'
  },
  {
    titre: 'Banque d’idées — vidéos courtes cuisine', categorie: 'Contenu', tags: ['video', 'idees', 'cuisine'], ageJours: 9,
    contenu: '1. Avant / après : dresser une assiette en 15 secondes.\n2. Le geste de la cheffe : réussir une sauce onctueuse.\n3. Trois ingrédients de saison, une recette simple.\n4. Une matinée au café, de la mise en place au service.\n5. Question fréquente : peut-on adapter un plat sans lactose ?\n\nFilmer en vertical, capter une accroche visuelle dès la première seconde et ajouter des sous-titres.'
  },
  {
    titre: 'Référencement — recettes végétariennes', categorie: 'Marketing', tags: ['seo', 'recettes', 'site-web'], ageJours: 16,
    contenu: '## Intention de recherche\nAider une personne qui veut cuisiner un dîner végétarien rapide avec des ingrédients simples.\n\n## Structure de l’article\n- Titre clair et descriptif\n- Temps de préparation, portions et ingrédients\n- Étapes numérotées\n- Substitutions et conservation\n- Questions fréquentes\n\nRédiger d’abord pour la lectrice ; vérifier ensuite les titres, liens internes et descriptions des images.'
  },
  {
    titre: 'Partenariats — créatrices culinaires locales', categorie: 'Marketing', tags: ['partenariats', 'local', 'campagne'], ageJours: 10,
    contenu: '## Critères de sélection\nUne audience locale et engagée, une ligne éditoriale compatible avec le café et une transparence sur les collaborations.\n\n## Prise de contact\nProposer une dégustation et un brief court, sans demander un avis positif garanti. Confirmer par écrit les livrables, la date, la rémunération et la mention du partenariat.\n\nMesurer les clics et réservations avec un lien distinct par partenaire.'
  },
  {
    titre: 'Recette — curry de pois chiches et épinards', categorie: 'Recettes', tags: ['vegetarien', 'diner', 'recette'], ageJours: 18, estFavorite: true,
    contenu: '## Pour 4 personnes · 30 minutes\n- 2 boîtes de pois chiches égouttés (environ 500 g)\n- 200 g d’épinards frais\n- 400 g de tomates concassées\n- 20 cl de lait de coco\n- 1 oignon, 2 gousses d’ail, 2 c. à café de curry\n\n## Préparation\n1. Faire revenir l’oignon et l’ail dans une cuillère d’huile.\n2. Ajouter le curry, les tomates et les pois chiches. Mijoter 15 minutes.\n3. Verser le lait de coco, ajouter les épinards et cuire 5 minutes.\n4. Rectifier l’assaisonnement et servir avec du riz.\n\nConservation : 3 jours au réfrigérateur dans un récipient fermé. Allergène à vérifier : noix de coco.'
  },
  {
    titre: 'Recette — granola maison aux amandes', categorie: 'Recettes', tags: ['petit-dejeuner', 'recette', 'shooting'], ageJours: 21,
    contenu: '## Pour un grand bocal · 35 minutes\n- 300 g de flocons d’avoine\n- 100 g d’amandes concassées\n- 60 g de graines de courge\n- 80 ml de sirop d’érable\n- 50 ml d’huile neutre\n\n## Préparation\n1. Mélanger les ingrédients secs, puis ajouter le sirop et l’huile.\n2. Étaler sur une plaque et cuire 25 minutes à 160 °C en remuant à mi-cuisson.\n3. Laisser refroidir complètement avant de mettre en bocal.\n\nConservation : jusqu’à deux semaines dans un contenant hermétique. Contient des fruits à coque et du gluten selon les flocons utilisés.'
  },
  {
    titre: 'Recette — tarte fine aux pommes', categorie: 'Recettes', tags: ['dessert', 'saison', 'recette'], ageJours: 23,
    contenu: '## Pour 6 parts · 40 minutes\n- 1 pâte feuilletée\n- 4 pommes\n- 25 g de beurre fondu\n- 2 c. à soupe de sucre roux\n\n## Préparation\n1. Préchauffer le four à 190 °C. Couper les pommes en fines tranches.\n2. Disposer les pommes sur la pâte en gardant un bord libre.\n3. Badigeonner de beurre et saupoudrer de sucre.\n4. Cuire 25 à 30 minutes, jusqu’à ce que la pâte soit dorée.\n\nServir tiède. Vérifier les allergènes indiqués sur la pâte utilisée.'
  },
  {
    titre: 'Préparation du shooting culinaire', categorie: 'Organisation', tags: ['shooting', 'production', 'checklist'], ageJours: 2, estEpinglee: true,
    contenu: '## Avant le jour J\n- [x] Définir les trois recettes à photographier\n- [ ] Valider les accessoires et le fond avec la cliente\n- [ ] Préparer la liste de courses\n- [ ] Charger batteries et cartes mémoire\n\n## Sur place\n- [ ] Photographier chaque plat en plan large et rapproché\n- [ ] Prendre une photo de l’équipe au travail\n- [ ] Vérifier l’accord pour toute personne identifiable\n\n## Après\n- [ ] Sauvegarder les originaux sur deux supports\n- [ ] Sélectionner les visuels et faire valider les légendes.'
  },
  {
    titre: 'Liste de courses — shooting recettes', categorie: 'Organisation', tags: ['shooting', 'courses', 'recettes'], ageJours: 1,
    contenu: '## Produits frais\n- [ ] 4 pommes\n- [ ] 200 g d’épinards\n- [ ] 1 oignon et 2 gousses d’ail\n\n## Épicerie\n- [ ] Pois chiches, tomates concassées, lait de coco\n- [ ] Flocons d’avoine, amandes, graines de courge\n- [ ] Sirop d’érable et épices\n\n## Matériel\n- [ ] Bocaux, torchons neutres, fonds photo\n\nVérifier le stock avant achat pour limiter le gaspillage.'
  },
  {
    titre: 'Plan de semaine — production et clients', categorie: 'Organisation', tags: ['planning', 'priorites'], ageJours: 1,
    contenu: '## Lundi\nRelire les retours d’Atelier Moka et mettre à jour le calendrier éditorial.\n\n## Mardi\nPréparer le shooting, les accessoires et les recettes tests.\n\n## Mercredi\nTourner les vidéos et sauvegarder les fichiers.\n\n## Jeudi\nMonter les premières vidéos et rédiger la newsletter.\n\n## Vendredi\nEnvoyer les contenus à valider et suivre les indicateurs de la semaine.\n\nGarder deux heures libres pour les corrections imprévues.'
  },
  {
    titre: 'Guide de ton — Atelier Moka', categorie: 'Clients', tags: ['atelier-moka', 'identite', 'redaction'], ageJours: 14,
    contenu: '## Voix de marque\nChaleureuse, simple et précise. Parler des plats, des personnes et du moment partagé sans superlatifs systématiques.\n\n## Exemples\nÀ privilégier : « Un brunch préparé sur place, à savourer à votre rythme. »\nÀ éviter : « Le meilleur brunch de la ville. »\n\n## Règles\nUtiliser le vouvoiement, indiquer les prix et horaires exacts, préciser les allergènes après validation de la carte.'
  },
  {
    titre: 'Campagne d’automne — bilan', categorie: 'Marketing', tags: ['bilan', 'archives'], ageJours: 65, estArchivee: true,
    contenu: '## Ce qui a fonctionné\nLes coulisses en vidéo ont suscité davantage de réponses que les photos de produits seules. La newsletter de rappel a généré des visites qualifiées.\n\n## À améliorer\nPrévoir les prises de vue plus tôt et utiliser un lien suivi par canal.\n\nCe bilan est archivé pour servir de référence aux prochaines campagnes.'
  },
  {
    titre: 'Brouillon abandonné — ancienne légende', categorie: 'Contenu', tags: ['brouillon', 'corbeille'], ageJours: 11, estSupprimee: true,
    contenu: 'Ancienne version d’une légende Instagram. Conservée ici uniquement pour tester la corbeille et la restauration.'
  }
];

async function main() {
  const email = process.env.SEED_TEST_USER_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error('Définir SEED_TEST_USER_EMAIL pour choisir le compte de test.');
  if (email === 'demo@notes.local') throw new Error('Utiliser un compte différent du compte de démonstration.');
  const utilisateur = await prisma.utilisateur.findUnique({ where: { email }, select: { id: true } });
  if (!utilisateur) throw new Error(`Compte introuvable : ${email}`);

  const fichiersSupprimes = await prisma.pieceJointe.findMany({
    where: { note: { utilisateurId: utilisateur.id, titre: { in: anciensTitres } } },
    select: { chemin: true }
  });
  let ajoutees = 0;
  await prisma.$transaction(async (tx) => {
    await tx.note.deleteMany({ where: { utilisateurId: utilisateur.id, titre: { in: anciensTitres } } });

    const idsCategories = new Map<string, string>();
    for (const categorie of categories) {
      const cible = await tx.categorie.upsert({
        where: { nom_utilisateurId: { nom: categorie.nom, utilisateurId: utilisateur.id } },
        update: {},
        create: { ...categorie, utilisateurId: utilisateur.id }
      });
      idsCategories.set(categorie.nom, cible.id);
    }

    for (const exemple of exemples) {
      const dejaPresente = await tx.note.findFirst({ where: { utilisateurId: utilisateur.id, titre: exemple.titre } });
      if (dejaPresente) continue;
      const date = new Date(Date.now() - exemple.ageJours * 24 * 60 * 60 * 1000);
      const note = await tx.note.create({
        data: {
          titre: exemple.titre, contenu: exemple.contenu,
          categorieId: idsCategories.get(exemple.categorie), utilisateurId: utilisateur.id,
          couleur: categories.find((categorie) => categorie.nom === exemple.categorie)!.couleur,
          estFavorite: exemple.estFavorite ?? false,
          estEpinglee: exemple.estEpinglee ?? false,
          estArchivee: exemple.estArchivee ?? false,
          estSupprimee: exemple.estSupprimee ?? false,
          supprimeeAt: exemple.estSupprimee ? date : null,
          createdAt: date, updatedAt: date
        }
      });
      for (const nom of exemple.tags) {
        const tag = await tx.tag.upsert({
          where: { nom_utilisateurId: { nom, utilisateurId: utilisateur.id } },
          update: {}, create: { nom, utilisateurId: utilisateur.id }
        });
        await tx.noteTag.create({ data: { noteId: note.id, tagId: tag.id } });
      }
      ajoutees++;
    }
    await tx.categorie.deleteMany({
      where: { utilisateurId: utilisateur.id, nom: { in: ['Travail', 'Personnel', 'Apprentissage'] }, notes: { none: {} } }
    });
    await tx.tag.deleteMany({ where: { utilisateurId: utilisateur.id, notes: { none: {} } } });
  });

  for (const piece of fichiersSupprimes) await unlink(piece.chemin).catch(() => undefined);

  const noteAvecBrief = await prisma.note.findFirst({
    where: { utilisateurId: utilisateur.id, titre: 'Brief client — Atelier Moka' },
    include: { piecesJointes: true }
  });
  if (noteAvecBrief && !noteAvecBrief.piecesJointes.some((piece) => piece.nomOriginal === 'brief-atelier-moka.txt')) {
    const dossier = join(process.cwd(), 'uploads', 'notes');
    await mkdir(dossier, { recursive: true });
    const nomFichier = `brief-atelier-moka-${noteAvecBrief.id}.txt`;
    const chemin = join(dossier, nomFichier);
    const contenu = 'Brief Atelier Moka\nObjectif : lancer la carte brunch de janvier 2027.\nLivrables : 4 vidéos, 8 photos, 2 newsletters.\nBudget média indicatif : 450 EUR.\nDonnées fictives pour la démonstration.\n';
    await writeFile(chemin, contenu, 'utf8');
    await prisma.pieceJointe.create({
      data: { noteId: noteAvecBrief.id, nomOriginal: 'brief-atelier-moka.txt', nomFichier, typeMime: 'text/plain', taille: Buffer.byteLength(contenu), chemin }
    });
  }
  console.log(`Compte ${email} : ${ajoutees} notes professionnelles ajoutées, ${exemples.length} prévues.`);
}

main().catch((erreur) => {
  console.error('Erreur pendant le seed professionnel', erreur);
  process.exit(1);
}).finally(async () => prisma.$disconnect());
