import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { CreerNoteDto, ModifierNoteDto, RechercherNotesDto } from './dto/note.dto';
import { genererJson, genererMarkdown, genererPdf } from './notes-export';

const inclusionNote = {
  categorie: true,
  tags: { include: { tag: true } },
  piecesJointes: true
} satisfies Prisma.NoteInclude;

const dossierUploads = join(process.cwd(), 'uploads', 'notes');

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async lister(utilisateurId: string, filtre: RechercherNotesDto) {
    const page = filtre.page ?? 1;
    const limite = filtre.limite ?? 12;
    const where: Prisma.NoteWhereInput = {
      utilisateurId,
      estSupprimee: filtre.corbeille === true,
      ...(filtre.categorieId ? { categorieId: filtre.categorieId } : {}),
      ...(filtre.favoris !== undefined ? { estFavorite: filtre.favoris } : {}),
      ...(filtre.archivees !== undefined ? { estArchivee: filtre.archivees } : {}),
      ...(filtre.epinglees !== undefined ? { estEpinglee: filtre.epinglees } : {}),
      ...(filtre.tagId ? { tags: { some: { tagId: filtre.tagId } } } : {}),
      ...(filtre.recherche
        ? { OR: [{ titre: { contains: filtre.recherche, mode: 'insensitive' } }, { contenu: { contains: filtre.recherche, mode: 'insensitive' } }] }
        : {})
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.note.findMany({ where, include: inclusionNote, orderBy: [{ estEpinglee: 'desc' }, { updatedAt: 'desc' }], skip: (page - 1) * limite, take: limite }),
      this.prisma.note.count({ where })
    ]);
    return { items, pagination: { page, limite, total, pages: Math.ceil(total / limite) } };
  }

  async creer(utilisateurId: string, dto: CreerNoteDto) {
    await this.verifierCategorie(utilisateurId, dto.categorieId);
    const tags = await this.preparerTags(utilisateurId, dto.tags);
    return this.prisma.note.create({
      data: {
        titre: dto.titre,
        contenu: dto.contenu,
        couleur: dto.couleur,
        categorieId: dto.categorieId ?? null,
        utilisateurId,
        tags: { create: tags.map((tag) => ({ tagId: tag.id })) }
      },
      include: inclusionNote
    });
  }

  async obtenir(utilisateurId: string, id: string, inclureCorbeille = false) {
    const note = await this.prisma.note.findFirst({ where: { id, utilisateurId, ...(inclureCorbeille ? {} : { estSupprimee: false }) }, include: inclusionNote });
    if (!note) throw new NotFoundException('Note introuvable');
    return note;
  }

  async modifier(utilisateurId: string, id: string, dto: ModifierNoteDto) {
    await this.obtenir(utilisateurId, id);
    await this.verifierCategorie(utilisateurId, dto.categorieId);
    const tags = dto.tags ? await this.preparerTags(utilisateurId, dto.tags) : undefined;
    return this.prisma.note.update({
      where: { id },
      data: {
        titre: dto.titre,
        contenu: dto.contenu,
        couleur: dto.couleur,
        ...(dto.categorieId !== undefined ? { categorieId: dto.categorieId } : {}),
        ...(tags ? { tags: { deleteMany: {}, create: tags.map((tag) => ({ tagId: tag.id })) } } : {})
      },
      include: inclusionNote
    });
  }

  async supprimer(utilisateurId: string, id: string) {
    await this.obtenir(utilisateurId, id);
    await this.prisma.note.update({ where: { id }, data: { estSupprimee: true, supprimeeAt: new Date(), estEpinglee: false } });
    return { id };
  }

  async restaurer(utilisateurId: string, id: string) {
    await this.obtenir(utilisateurId, id, true);
    return this.prisma.note.update({ where: { id }, data: { estSupprimee: false, supprimeeAt: null }, include: inclusionNote });
  }

  async supprimerDefinitivement(utilisateurId: string, id: string) {
    const note = await this.obtenir(utilisateurId, id, true);
    await Promise.all(note.piecesJointes.map((piece) => this.supprimerFichier(piece.chemin)));
    await this.prisma.note.delete({ where: { id } });
    return { id };
  }

  async basculerFavori(utilisateurId: string, id: string) {
    const note = await this.obtenir(utilisateurId, id);
    return this.prisma.note.update({ where: { id }, data: { estFavorite: !note.estFavorite }, include: inclusionNote });
  }

  async basculerArchive(utilisateurId: string, id: string) {
    const note = await this.obtenir(utilisateurId, id);
    return this.prisma.note.update({ where: { id }, data: { estArchivee: !note.estArchivee }, include: inclusionNote });
  }

  async basculerEpingle(utilisateurId: string, id: string) {
    const note = await this.obtenir(utilisateurId, id);
    return this.prisma.note.update({ where: { id }, data: { estEpinglee: !note.estEpinglee }, include: inclusionNote });
  }

  async ajouterPieceJointe(utilisateurId: string, noteId: string, fichier?: { originalname: string; mimetype: string; size: number; buffer: Buffer }) {
    if (!fichier) throw new BadRequestException('Aucun fichier envoye');
    if (fichier.size > 5 * 1024 * 1024) throw new BadRequestException('Le fichier ne doit pas depasser 5 Mo');
    await this.obtenir(utilisateurId, noteId);
    await mkdir(dossierUploads, { recursive: true });
    const extension = fichier.originalname.includes('.') ? fichier.originalname.split('.').pop() : 'bin';
    const nomFichier = `${randomUUID()}.${extension}`;
    const chemin = join(dossierUploads, nomFichier);
    await writeFile(chemin, fichier.buffer);
    return this.prisma.pieceJointe.create({
      data: { noteId, nomOriginal: fichier.originalname, nomFichier, typeMime: fichier.mimetype, taille: fichier.size, chemin }
    });
  }

  async supprimerPieceJointe(utilisateurId: string, pieceId: string) {
    const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, note: { utilisateurId } } });
    if (!piece) throw new NotFoundException('Piece jointe introuvable');
    await this.supprimerFichier(piece.chemin);
    await this.prisma.pieceJointe.delete({ where: { id: pieceId } });
    return { id: pieceId };
  }

  async exporter(utilisateurId: string, format: 'json' | 'markdown' | 'pdf') {
    if (!['json', 'markdown', 'pdf'].includes(format)) throw new BadRequestException('Format export invalide');
    const notes = await this.prisma.note.findMany({
      where: { utilisateurId, estSupprimee: false },
      include: inclusionNote,
      orderBy: [{ estEpinglee: 'desc' }, { updatedAt: 'desc' }]
    });
    const suffixe = new Date().toISOString().slice(0, 10);
    if (format === 'json') return { contenu: genererJson(notes), typeMime: 'application/json; charset=utf-8', nomFichier: `notes-app-export-${suffixe}.json` };
    if (format === 'markdown') return { contenu: genererMarkdown(notes), typeMime: 'text/markdown; charset=utf-8', nomFichier: `notes-app-export-${suffixe}.md` };
    return { contenu: await genererPdf(notes), typeMime: 'application/pdf', nomFichier: `notes-app-export-${suffixe}.pdf` };
  }

  private async verifierCategorie(utilisateurId: string, categorieId?: string | null) {
    if (!categorieId) return;
    const categorie = await this.prisma.categorie.findFirst({ where: { id: categorieId, utilisateurId } });
    if (!categorie) throw new BadRequestException('Categorie invalide');
  }

  private async preparerTags(utilisateurId: string, noms?: string[]) {
    if (!noms?.length) return [];
    const uniques = [...new Set(noms.map((nom) => nom.trim().toLowerCase()).filter(Boolean))];
    return Promise.all(
      uniques.map((nom) =>
        this.prisma.tag.upsert({
          where: { nom_utilisateurId: { nom, utilisateurId } },
          update: {},
          create: { nom, utilisateurId }
        })
      )
    );
  }

  private async supprimerFichier(chemin: string) {
    await unlink(chemin).catch(() => undefined);
  }

}
