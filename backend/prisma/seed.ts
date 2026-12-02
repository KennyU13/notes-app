import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

const prisma = new PrismaClient();

async function main() {
  if (process.env.SEED_DEMO_DATA !== 'true') {
    console.log('Seed ignore : SEED_DEMO_DATA different de true.');
    return;
  }

  const motDePasse = await bcrypt.hash('password123', 12);
  const utilisateur = await prisma.utilisateur.upsert({
    where: { email: 'demo@notes.local' },
    update: {},
    create: {
      email: 'demo@notes.local',
      motDePasse,
      prenom: 'Demo',
      nom: 'Notes'
    }
  });

  const travail = await prisma.categorie.upsert({
    where: { nom_utilisateurId: { nom: 'Travail', utilisateurId: utilisateur.id } },
    update: {},
    create: {
      nom: 'Travail',
      couleur: '#06b6d4',
      icone: 'Briefcase',
      utilisateurId: utilisateur.id
    }
  });

  const personnel = await prisma.categorie.upsert({
    where: { nom_utilisateurId: { nom: 'Personnel', utilisateurId: utilisateur.id } },
    update: {},
    create: {
      nom: 'Personnel',
      couleur: '#8b5cf6',
      icone: 'User',
      utilisateurId: utilisateur.id
    }
  });

  const apprentissage = await prisma.categorie.upsert({
    where: { nom_utilisateurId: { nom: 'Apprentissage', utilisateurId: utilisateur.id } },
    update: {},
    create: {
      nom: 'Apprentissage',
      couleur: '#22c55e',
      icone: 'Book',
      utilisateurId: utilisateur.id
    }
  });

  const tagDemo = await prisma.tag.upsert({
    where: { nom_utilisateurId: { nom: 'demo', utilisateurId: utilisateur.id } },
    update: {},
    create: { nom: 'demo', utilisateurId: utilisateur.id }
  });

  const noteExistante = await prisma.note.findFirst({
    where: { utilisateurId: utilisateur.id, titre: 'Bienvenue dans Notes App' }
  });

  if (!noteExistante) {
    const note = await prisma.note.create({
      data: {
        titre: 'Bienvenue dans Notes App',
        contenu: 'Cette note est creee automatiquement pour verifier que la base, Prisma et les relations fonctionnent.',
        couleur: '#06b6d4',
        utilisateurId: utilisateur.id,
        categorieId: travail.id
      }
    });

    await prisma.noteTag.create({
      data: { noteId: note.id, tagId: tagDemo.id }
    });
  }

  const notesProjet = [
    {
      titre: 'Finaliser la gestion des exceptions',
      contenu: 'Verifier que les erreurs de connexion, inscription, validation et base de donnees retournent un format JSON clair avec message en francais.',
      couleur: '#6366f1',
      categorieId: travail.id,
      tags: ['backend', 'exceptions', 'auth'],
      estEpinglee: true
    },
    {
      titre: 'Tester le parcours Playwright',
      contenu: 'Executer le scenario complet : inscription, connexion, creation de categorie, note, edition, corbeille, profil et capture demo.',
      couleur: '#06b6d4',
      categorieId: apprentissage.id,
      tags: ['tests', 'playwright', 'qualite'],
      estEpinglee: true
    },
    {
      titre: 'Organiser les ports Docker',
      contenu: 'Garder Notes App sur le port 2000 pour eviter les conflits avec le portfolio et conserver le backend sur 3001.',
      couleur: '#22c55e',
      categorieId: travail.id,
      tags: ['docker', 'configuration'],
      estEpinglee: false
    },
    {
      titre: 'Preparer les donnees de demonstration',
      contenu: 'Ajouter un profil complet, des categories, des tags et plusieurs notes recentes afin de presenter le projet dans le README.',
      couleur: '#f59e0b',
      categorieId: personnel.id,
      tags: ['demo', 'readme', 'presentation'],
      estEpinglee: false
    }
  ];

  for (const noteProjet of notesProjet) {
    const existante = await prisma.note.findFirst({ where: { titre: noteProjet.titre, utilisateurId: utilisateur.id } });
    const note = existante
      ? await prisma.note.update({
          where: { id: existante.id },
          data: {
            contenu: noteProjet.contenu,
            couleur: noteProjet.couleur,
            categorieId: noteProjet.categorieId,
            estEpinglee: noteProjet.estEpinglee,
            estSupprimee: false,
            supprimeeAt: null,
            updatedAt: new Date()
          }
        })
      : await prisma.note.create({
          data: {
            titre: noteProjet.titre,
            contenu: noteProjet.contenu,
            couleur: noteProjet.couleur,
            utilisateurId: utilisateur.id,
            categorieId: noteProjet.categorieId,
            estEpinglee: noteProjet.estEpinglee
          }
        });

    await prisma.noteTag.deleteMany({ where: { noteId: note.id } });
    for (const nom of noteProjet.tags) {
      const tag = await prisma.tag.upsert({
        where: { nom_utilisateurId: { nom, utilisateurId: utilisateur.id } },
        update: {},
        create: { nom, utilisateurId: utilisateur.id }
      });
      await prisma.noteTag.create({ data: { noteId: note.id, tagId: tag.id } });
    }
  }

  type NoteDeTest = {
    titre: string;
    contenu: string;
    categorieId: string | null;
    couleur: string;
    tags: string[];
    estFavorite?: boolean;
    estEpinglee?: boolean;
    estArchivee?: boolean;
    estSupprimee?: boolean;
  };
  const notesDeTest: NoteDeTest[] = [
    {
      titre: 'Préparation API Notes',
      contenu: '## À vérifier\n- [ ] Authentification JWT\n- [ ] Création et modification des notes\n- [ ] Export JSON, Markdown et PDF\n\nPrévoir des messages d’erreur compréhensibles.',
      categorieId: travail.id, couleur: '#4338ca', tags: ['nestjs', 'prisma', 'api'], estEpinglee: true, estFavorite: true
    },
    {
      titre: 'Plan de révision TypeScript',
      contenu: '## Cette semaine\n- [x] Revoir les types génériques\n- [ ] Pratiquer les types conditionnels\n- [ ] Écrire deux exemples de hooks React.',
      categorieId: apprentissage.id, couleur: '#0891b2', tags: ['typescript', 'react', 'tests'], estFavorite: true
    },
    {
      titre: 'Idées personnelles',
      contenu: 'Rassembler les idées du mois, puis choisir trois priorités réalistes. Garder les petits projets visibles.',
      categorieId: personnel.id, couleur: '#16a34a', tags: ['objectifs', 'organisation']
    },
    {
      titre: 'Exercices TypeScript pour vendredi',
      contenu: 'Compléter les exercices sur les types conditionnels et préparer deux exemples pour la séance.',
      categorieId: apprentissage.id, couleur: '#0891b2', tags: ['typescript', 'exercices'], estFavorite: true
    },
    {
      titre: 'Compte rendu — réunion produit',
      contenu: '## Décisions\nSimplifier la création de notes sur mobile.\n\n## Prochaines étapes\n- [ ] Tester le formulaire sur 390 px\n- [ ] Relire les textes des boutons.',
      categorieId: travail.id, couleur: '#4338ca', tags: ['produit', 'reunion']
    },
    {
      titre: 'Liste de tâches de la semaine',
      contenu: '## Priorités\n- [x] Ranger les notes de travail\n- [ ] Vérifier les exports\n- [ ] Préparer la présentation.',
      categorieId: personnel.id, couleur: '#16a34a', tags: ['taches', 'organisation']
    },
    {
      titre: 'Article à relire sur React',
      contenu: 'Relire les parties sur les effets, les formulaires et les composants contrôlés.',
      categorieId: apprentissage.id, couleur: '#0891b2', tags: ['react', 'lecture']
    },
    {
      titre: 'Préparer une présentation claire et concise de la nouvelle interface de Notes App',
      contenu: 'Présenter le parcours de création, la recherche et la restauration d’une note. Garder des captures pour mobile et bureau.',
      categorieId: travail.id, couleur: '#d97706', tags: ['presentation', 'demo']
    },
    {
      titre: 'Questions pour le prochain entretien',
      contenu: 'Quelles fonctions font gagner du temps ? Quels obstacles restent sur mobile ? Quelles améliorations faut-il prioriser ?',
      categorieId: null, couleur: '#a855f7', tags: ['questions', 'personnel']
    },
    {
      titre: 'Recette de démonstration',
      contenu: 'Créer une catégorie, ajouter une note, la retrouver par recherche, l’archiver puis la restaurer.',
      categorieId: travail.id, couleur: '#d97706', tags: ['demo', 'tests']
    },
    {
      titre: 'Journal de lecture',
      contenu: 'Noter une idée importante après chaque chapitre et la classer avec un tag.',
      categorieId: personnel.id, couleur: '#16a34a', tags: ['lecture', 'personnel']
    },
    {
      titre: 'Ancien compte rendu archivé',
      contenu: 'Un exemple pour vérifier la vue Archives et l’action Désarchiver.',
      categorieId: travail.id, couleur: '#4338ca', tags: ['archive', 'reunion'], estArchivee: true
    },
    {
      titre: 'Brouillon à restaurer depuis la corbeille',
      contenu: 'Une note de test à restaurer, puis à supprimer définitivement si nécessaire.',
      categorieId: personnel.id, couleur: '#d97706', tags: ['corbeille', 'tests'], estSupprimee: true
    }
  ];

  for (const exemple of notesDeTest) {
    let note = await prisma.note.findFirst({
      where: { utilisateurId: utilisateur.id, titre: exemple.titre }
    });
    if (!note) {
      note = await prisma.note.create({
        data: {
          titre: exemple.titre,
          contenu: exemple.contenu,
          couleur: exemple.couleur,
          categorieId: exemple.categorieId,
          utilisateurId: utilisateur.id,
          estFavorite: exemple.estFavorite ?? false,
          estEpinglee: exemple.estEpinglee ?? false,
          estArchivee: exemple.estArchivee ?? false,
          estSupprimee: exemple.estSupprimee ?? false,
          supprimeeAt: exemple.estSupprimee ? new Date() : null
        }
      });
    }
    for (const nom of exemple.tags) {
      const tag = await prisma.tag.upsert({
        where: { nom_utilisateurId: { nom, utilisateurId: utilisateur.id } },
        update: {},
        create: { nom, utilisateurId: utilisateur.id }
      });
      await prisma.noteTag.upsert({
        where: { noteId_tagId: { noteId: note.id, tagId: tag.id } },
        update: {},
        create: { noteId: note.id, tagId: tag.id }
      });
    }
  }

  const noteAvecFichier = await prisma.note.findFirst({
    where: { utilisateurId: utilisateur.id, titre: 'Préparation API Notes' }
  });
  if (noteAvecFichier) {
    const nomOriginal = 'points-de-controle.txt';
    const contenu = 'Authentification\nNotes et catégories\nRecherche et export\n';
    const dossier = join(process.cwd(), 'uploads', 'notes');
    const chemin = join(dossier, 'demo-points-de-controle.txt');
    await mkdir(dossier, { recursive: true });
    await writeFile(chemin, contenu, 'utf8');
    const fichierExistant = await prisma.pieceJointe.findFirst({
      where: { noteId: noteAvecFichier.id, nomOriginal }
    });
    if (!fichierExistant) {
      await prisma.pieceJointe.create({
        data: {
          noteId: noteAvecFichier.id,
          nomOriginal,
          nomFichier: 'demo-points-de-controle.txt',
          typeMime: 'text/plain',
          taille: Buffer.byteLength(contenu),
          chemin
        }
      });
    }
  }

  console.log('Seed termine : compte demo@notes.local et notes de test prets.');
}

main()
  .catch((erreur) => {
    console.error('Erreur pendant le seed Prisma', erreur);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
