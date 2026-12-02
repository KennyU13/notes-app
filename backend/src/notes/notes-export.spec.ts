import { genererJson, genererMarkdown, NotePourExport } from './notes-export';

const note: NotePourExport = {
  titre: 'Recette — tarte fine aux pommes',
  contenu: '## Préparation\n- [ ] Couper les pommes\n- [x] Préchauffer le four',
  couleur: '#16a34a', estFavorite: true, estEpinglee: false, estArchivee: false,
  createdAt: new Date('2026-11-20T10:00:00Z'),
  updatedAt: new Date('2026-12-01T12:00:00Z'),
  categorie: { nom: 'Recettes' },
  tags: [{ tag: { nom: 'dessert' } }],
  piecesJointes: [{ nomOriginal: 'fiche-recette.txt', typeMime: 'text/plain', taille: 42 }]
};

describe('Export des notes', () => {
  it('produit un JSON portable sans identifiants internes ni contenu de fichier joint', () => {
    const exporte = JSON.parse(genererJson([note], new Date('2026-12-02T09:00:00Z')));
    expect(exporte.nombreDeNotes).toBe(1);
    expect(exporte.notes[0]).toMatchObject({
      titre: 'Recette — tarte fine aux pommes',
      categorie: 'Recettes', tags: ['dessert'], favorite: true
    });
    expect(exporte.notes[0].piecesJointes).toEqual([{ nom: 'fiche-recette.txt', type: 'text/plain', taille: 42 }]);
    expect(exporte.notes[0]).not.toHaveProperty('id');
    expect(exporte.notes[0]).not.toHaveProperty('utilisateurId');
  });

  it('conserve les accents, les tâches et la structure Markdown', () => {
    const exporte = genererMarkdown([note], new Date('2026-12-02T09:00:00Z'));
    expect(exporte).toContain('## Recette — tarte fine aux pommes');
    expect(exporte).toContain('- [ ] Couper les pommes');
    expect(exporte).toContain('**Catégorie :** Recettes');
    expect(exporte).toContain('**Pièces jointes (noms seulement) :**');
  });
});
