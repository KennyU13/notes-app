import toast from 'react-hot-toast';
import { createElement } from 'react';
import { create } from 'zustand';
import { notesService, NotePayload } from '../services/notes';
import { Note } from '../types';

type Filtres = { recherche?: string; categorieId?: string; tagId?: string; favoris?: boolean; archivees?: boolean; corbeille?: boolean };
type EtatNotes = {
  notes: Note[];
  noteActive: Note | null;
  chargement: boolean;
  total: number;
  page: number;
  erreur: string | null;
  filtres: Filtres;
  definirFiltres: (filtres: Partial<Filtres>) => void;
  charger: (silencieux?: boolean) => Promise<void>;
  chargerPlus: () => Promise<void>;
  creer: (payload: NotePayload) => Promise<Note>;
  modifier: (id: string, payload: Partial<NotePayload>) => Promise<Note>;
  supprimer: (id: string) => Promise<void>;
  restaurer: (id: string) => Promise<void>;
  supprimerDefinitivement: (id: string) => Promise<void>;
  favori: (id: string) => Promise<void>;
  archiver: (id: string) => Promise<void>;
  epingler: (id: string) => Promise<void>;
};

const remplacer = (notes: Note[], note: Note) => notes.map((item) => (item.id === note.id ? note : item));
let derniereRequete = 0;

export const useNotesStore = create<EtatNotes>((set, get) => ({
  notes: [],
  noteActive: null,
  chargement: false,
  total: 0,
  page: 1,
  erreur: null,
  filtres: {},
  definirFiltres: (filtres) => set((s) => ({ filtres: { ...s.filtres, ...filtres } })),
  charger: async (silencieux = false) => {
    const requete = ++derniereRequete;
    if (!silencieux) set({ chargement: true });
    try {
      const reponse = await notesService.lister({ ...get().filtres, page: 1, limite: 12 });
      if (requete === derniereRequete) set({ notes: reponse.items, total: reponse.pagination.total, page: 1, erreur: null });
    } catch {
      if (requete === derniereRequete) set({ erreur: 'Impossible de charger les notes.' });
    } finally {
      if (requete === derniereRequete) set({ chargement: false });
    }
  },
  chargerPlus: async () => {
    const page = get().page + 1;
    const requete = derniereRequete;
    try {
      const reponse = await notesService.lister({ ...get().filtres, page, limite: 12 });
      if (requete === derniereRequete) set((s) => ({
        notes: [...s.notes, ...reponse.items.filter((note: Note) => !s.notes.some((item) => item.id === note.id))],
        total: reponse.pagination.total,
        page,
        erreur: null
      }));
    } catch {
      set({ erreur: 'Impossible de charger la suite des notes.' });
    }
  },
  creer: async (payload) => {
    const note = await notesService.creer(payload);
    set((s) => ({ notes: [note, ...s.notes] }));
    void get().charger(true);
    toast.success('Note creee');
    return note;
  },
  modifier: async (id, payload) => {
    const note = await notesService.modifier(id, payload);
    set((s) => ({ notes: remplacer(s.notes, note), noteActive: note }));
    void get().charger(true);
    toast.success('Note mise a jour');
    return note;
  },
  supprimer: async (id) => {
    await notesService.supprimer(id);
    set((s) => ({ notes: s.notes.filter((note) => note.id !== id) }));
    void get().charger(true);
    toast((notification) => createElement('span', null, 'Note déplacée dans la corbeille ', createElement('button', {
      className: 'ml-2 font-semibold underline',
      onClick: () => { toast.dismiss(notification.id); void get().restaurer(id); }
    }, 'Annuler')), { duration: 6000 });
  },
  restaurer: async (id) => {
    const note = await notesService.restaurer(id);
    set((s) => ({ notes: s.notes.filter((item) => item.id !== id), noteActive: note }));
    void get().charger(true);
    toast.success('Note restauree');
  },
  supprimerDefinitivement: async (id) => {
    await notesService.supprimerDefinitivement(id);
    set((s) => ({ notes: s.notes.filter((note) => note.id !== id) }));
    void get().charger(true);
    toast.success('Note supprimee definitivement');
  },
  favori: async (id) => {
    const note = await notesService.favori(id);
    set((s) => ({ notes: remplacer(s.notes, note) }));
    void get().charger(true);
  },
  archiver: async (id) => {
    const note = await notesService.archiver(id);
    set((s) => ({ notes: remplacer(s.notes, note) }));
    void get().charger(true);
  },
  epingler: async (id) => {
    const note = await notesService.epingler(id);
    set((s) => ({ notes: remplacer(s.notes, note) }));
    void get().charger(true);
  }
}));
