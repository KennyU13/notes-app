export type NotePourExport = {
  titre: string;
  contenu: string;
  couleur: string;
  estFavorite: boolean;
  estEpinglee: boolean;
  estArchivee: boolean;
  createdAt: Date;
  updatedAt: Date;
  categorie: { nom: string } | null;
  tags: { tag: { nom: string } }[];
  piecesJointes: { nomOriginal: string; typeMime: string; taille: number }[];
};

const formatDate = (date: Date) => new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Europe/Paris'
}).format(date);

const nettoyerTexte = (texte: string) => texte
  .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
  .replace(/(\*\*|__|`)/g, '');

export function genererJson(notes: NotePourExport[], dateExport = new Date()) {
  return JSON.stringify({
    version: 1,
    exporteLe: dateExport.toISOString(),
    nombreDeNotes: notes.length,
    notePiecesJointes: 'Les fichiers joints ne sont pas inclus dans cet export.',
    notes: notes.map((note) => ({
      titre: note.titre,
      contenu: note.contenu,
      categorie: note.categorie?.nom ?? null,
      tags: note.tags.map(({ tag }) => tag.nom),
      couleur: note.couleur,
      favorite: note.estFavorite,
      epinglee: note.estEpinglee,
      archivee: note.estArchivee,
      creeeLe: note.createdAt.toISOString(),
      modifieeLe: note.updatedAt.toISOString(),
      piecesJointes: note.piecesJointes.map((piece) => ({
        nom: piece.nomOriginal,
        type: piece.typeMime,
        taille: piece.taille
      }))
    }))
  }, null, 2);
}

export function genererMarkdown(notes: NotePourExport[], dateExport = new Date()) {
  const introduction = [
    '# Mes notes',
    '',
    `Export du ${formatDate(dateExport)} · ${notes.length} note${notes.length > 1 ? 's' : ''}`,
    '',
    '> Les fichiers joints sont listés mais ne sont pas inclus dans cet export.',
    ''
  ];
  const sections = notes.map((note) => {
    const etats = [note.estArchivee && 'Archivée', note.estEpinglee && 'Épinglée', note.estFavorite && 'Favorite'].filter(Boolean);
    const lignes = [
      `## ${note.titre.replace(/\n/g, ' ')}`,
      '',
      `**Catégorie :** ${note.categorie?.nom ?? 'Sans catégorie'}  `,
      `**Modifiée le :** ${formatDate(note.updatedAt)}  `,
      `**Tags :** ${note.tags.length ? note.tags.map(({ tag }) => `#${tag.nom}`).join(' ') : 'Aucun'}${etats.length ? `  \n**État :** ${etats.join(', ')}` : ''}`,
      '',
      note.contenu.trim() || '*Note vide*'
    ];
    if (note.piecesJointes.length) {
      lignes.push('', '**Pièces jointes (noms seulement) :**', ...note.piecesJointes.map((piece) => `- ${piece.nomOriginal}`));
    }
    return lignes.join('\n');
  });
  return [...introduction, ...sections.flatMap((section, index) => index ? ['---', '', section, ''] : [section, ''])].join('\n');
}

export async function genererPdf(notes: NotePourExport[], dateExport = new Date()): Promise<Buffer> {
  const PDFDocument = require('pdfkit') as typeof import('pdfkit');
  return new Promise((resolve, reject) => {
    const ordonnees = [...notes].sort((a, b) =>
      (a.categorie?.nom ?? 'Sans catégorie').localeCompare(b.categorie?.nom ?? 'Sans catégorie', 'fr') ||
      b.updatedAt.getTime() - a.updatedAt.getTime()
    );
    const categories = [...new Set(ordonnees.map((note) => note.categorie?.nom ?? 'Sans catégorie'))];
    const actives = notes.filter((note) => !note.estArchivee).length;
    const archivees = notes.length - actives;
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 54, right: 54, bottom: 66, left: 54 },
      bufferPages: true,
      info: { Title: 'Mes notes', Author: 'Notes App', Subject: 'Export personnel de notes' }
    });
    const morceaux: Buffer[] = [];
    doc.on('data', (morceau: Buffer) => morceaux.push(Buffer.from(morceau)));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(morceaux)));

    doc.fillColor('#4338ca').font('Helvetica-Bold').fontSize(9).text('NOTES APP  —  EXPORT DOCUMENT');
    doc.moveDown(0.7);
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(26).text('Mes notes');
    doc.moveDown(0.25);
    doc.fillColor('#4b5563').font('Helvetica').fontSize(10)
      .text(`Export du ${formatDate(dateExport)}  |  ${notes.length} note${notes.length > 1 ? 's' : ''} (${actives} active${actives > 1 ? 's' : ''} · ${archivees} archivée${archivees > 1 ? 's' : ''})`);
    doc.moveDown(0.6);
    doc.strokeColor('#dde3ee').lineWidth(1).moveTo(54, doc.y).lineTo(541, doc.y).stroke();
    doc.moveDown(1.2);

    const sommairePages = Math.max(1, Math.ceil(notes.length / 20));
    const sommaireY = doc.y + 29;
    if (!notes.length) {
      doc.fillColor('#4b5563').fontSize(12).text('Aucune note à exporter.');
    } else {
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(13).text('Sommaire');
      doc.fillColor('#4b5563').font('Helvetica').fontSize(9)
        .text(`${categories.length} catégorie${categories.length > 1 ? 's' : ''} · notes actives et archivées`, 54, doc.y + 4);
      for (let index = 1; index < sommairePages; index++) doc.addPage();
      doc.addPage();
    }

    let derniereCategorie = '';
    const pagesNotes: number[] = [];
    for (const [index, note] of ordonnees.entries()) {
      const categorie = note.categorie?.nom ?? 'Sans catégorie';
      if (doc.y > 640) doc.addPage();
      if (categorie !== derniereCategorie) {
        if (doc.y > 610) doc.addPage();
        doc.moveDown(0.5);
        doc.fillColor('#4338ca').font('Helvetica-Bold').fontSize(14).text(`Catégorie : ${categorie}`);
        doc.moveDown(0.15);
        doc.strokeColor('#4338ca').lineWidth(1).moveTo(54, doc.y).lineTo(541, doc.y).stroke();
        doc.moveDown(0.7);
        derniereCategorie = categorie;
      }
      pagesNotes.push(doc.bufferedPageRange().count);
      doc.fillColor('#4338ca').font('Helvetica-Bold').fontSize(8).text(`NOTE ${index + 1} / ${notes.length}`);
      doc.moveDown(0.25);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(15).text(note.titre, { lineGap: 2 });
      doc.moveDown(0.35);
      const etats = [note.estArchivee && 'Archivée', note.estEpinglee && 'Épinglée', note.estFavorite && 'Favorite'].filter(Boolean);
      const meta = [categorie, `Modifiée le ${formatDate(note.updatedAt)}`, ...etats].join('  |  ');
      doc.fillColor('#4b5563').font('Helvetica').fontSize(9).text(meta);
      if (note.tags.length) {
        doc.moveDown(0.2);
        doc.fillColor('#4338ca').fontSize(9).text(note.tags.map(({ tag }) => `#${tag.nom}`).join('  '));
      }
      doc.moveDown(0.7);

      for (const ligne of (note.contenu.trim() || 'Note vide').split(/\r?\n/)) {
        const titre = ligne.match(/^#{1,6}\s+(.+)$/);
        const tache = ligne.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
        const puce = ligne.match(/^\s*[-*]\s+(.+)$/);
        const tableau = ligne.trim().startsWith('|') ? ligne.split('|').slice(1, -1).map((cellule) => cellule.trim()) : null;
        if (!ligne.trim()) {
          doc.moveDown(0.35);
        } else if (tableau?.every((cellule) => /^:?-{3,}:?$/.test(cellule))) {
          continue;
        } else if (titre) {
          doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(nettoyerTexte(titre[1]), { lineGap: 2 });
          doc.moveDown(0.25);
        } else if (tableau) {
          doc.fillColor('#374151').font('Helvetica').fontSize(9).text(tableau.join('   ·   '), { indent: 12, lineGap: 2 });
          doc.moveDown(0.25);
        } else {
          const texte = tache ? `${tache[1].toLowerCase() === 'x' ? '[x]' : '[ ]'}  ${tache[2]}` : puce ? `•  ${puce[1]}` : ligne;
          doc.fillColor('#374151').font('Helvetica').fontSize(10).text(nettoyerTexte(texte), {
            indent: tache || puce ? 12 : 0,
            lineGap: 3
          });
          doc.moveDown(0.25);
        }
      }

      if (note.piecesJointes.length) {
        doc.moveDown(0.35);
        doc.fillColor('#4b5563').font('Helvetica-Bold').fontSize(9).text('PIÈCES JOINTES (NOMS SEULEMENT)');
        doc.font('Helvetica').text(note.piecesJointes.map((piece) => piece.nomOriginal).join(', '));
      }
      doc.moveDown(0.7);
      if (doc.y < 755) {
        doc.strokeColor('#dde3ee').lineWidth(0.7).moveTo(54, doc.y).lineTo(541, doc.y).stroke();
        doc.moveDown(0.9);
      }
    }

    if (notes.length) {
      for (let pageIndex = 0; pageIndex < sommairePages; pageIndex++) {
        doc.switchToPage(pageIndex);
        const debut = pageIndex * 20;
        const fin = Math.min(debut + 20, ordonnees.length);
        const yDepart = pageIndex === 0 ? sommaireY : 100;
        if (pageIndex > 0) doc.fillColor('#111827').font('Helvetica-Bold').fontSize(16).text('Sommaire (suite)', 54, 64);
        for (let index = debut; index < fin; index++) {
          const note = ordonnees[index];
          const y = yDepart + (index - debut) * 24;
          const libelle = `${note.categorie?.nom ?? 'Sans catégorie'} — ${note.titre.replace(/\s+/g, ' ')}`;
          doc.fillColor('#111827').font('Helvetica').fontSize(9)
            .text(libelle, 66, y, { width: 415, height: 16, ellipsis: true, lineBreak: false });
          doc.fillColor('#4b5563').fontSize(9)
            .text(`p. ${pagesNotes[index]}`, 494, y, { width: 45, align: 'right', lineBreak: false });
        }
      }
    }

    const pages = doc.bufferedPageRange();
    for (let index = pages.start; index < pages.start + pages.count; index++) {
      doc.switchToPage(index);
      const margeBasse = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.strokeColor('#dde3ee').lineWidth(0.7).moveTo(54, 788).lineTo(541, 788).stroke();
      doc.fillColor('#6b7280').font('Helvetica').fontSize(8)
        .text('Notes App  ·  Export personnel', 54, 798, { lineBreak: false });
      doc.text(`${index + 1} / ${pages.count}`, 485, 798, { width: 56, align: 'right', lineBreak: false });
      doc.page.margins.bottom = margeBasse;
    }
    doc.end();
  });
}
