import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { NoteEditor } from '../components/NoteEditor';
import { notesService } from '../services/notes';
import { useCategoriesStore } from '../stores/categoriesStore';
import { useNotesStore } from '../stores/notesStore';
import { Note } from '../types';

export function NoteFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const { creer, modifier } = useNotesStore();
  const { categories, charger: chargerCategories } = useCategoriesStore();
  const [note, setNote] = useState<Note | null>(null);
  useEffect(() => { if (id) void notesService.obtenir(id).then(setNote); }, [id]);
  useEffect(() => { void chargerCategories(); }, [chargerCategories]);
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{id ? 'Modifier la note' : 'Nouvelle note'}</h1>
      <NoteEditor note={note} categories={categories} onRetour={() => navigate('/notes')} initialCategorieId={search.get('categorieId') ?? ''} onEnregistrer={async (payload) => {
        const { fichiers, ...donnees } = payload;
        const enregistree = id ? await modifier(id, donnees) : await creer(donnees);
        if (fichiers?.length) {
          const resultats = await Promise.allSettled(fichiers.map((fichier) => notesService.ajouterPieceJointe(enregistree.id, fichier)));
          const echecs = resultats.filter((resultat) => resultat.status === 'rejected').length;
          if (echecs) toast.error(`${echecs} fichier(s) non envoyés. La note a été enregistrée.`);
        }
        setNote(fichiers?.length ? await notesService.obtenir(enregistree.id).catch(() => enregistree) : enregistree);
        if (!id) navigate(`/notes/${enregistree.id}`);
      }} />
    </div>
  );
}
