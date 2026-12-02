import { IconBook, IconBriefcase, IconCalendar, IconChartBar, IconDeviceFloppy, IconFolder, IconHeart, IconPalette, IconPencil, IconPlus, IconTrash } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { notesService } from '../services/notes';
import { useCategoriesStore } from '../stores/categoriesStore';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useNavigate } from 'react-router-dom';

const couleurs = ['#06b6d4', '#8b5cf6', '#14b8a6', '#f59e0b', '#ef4444', '#ec4899'];
const icones = ['Folder', 'Briefcase', 'ChartBar', 'Pencil', 'Book', 'Calendar', 'Heart', 'Palette'];
const IconeCategorie = ({ nom }: { nom: string }) => {
  const Icone = ({ Folder: IconFolder, Briefcase: IconBriefcase, ChartBar: IconChartBar, Pencil: IconPencil, Book: IconBook, Calendar: IconCalendar, Heart: IconHeart, Palette: IconPalette } as Record<string, typeof IconFolder>)[nom] ?? IconFolder;
  return <Icone size={20} />;
};

export function CategoriesPage() {
  const navigate = useNavigate();
  const { categories, charger, creer, modifier, supprimer } = useCategoriesStore();
  const [nom, setNom] = useState('');
  const [couleur, setCouleur] = useState(couleurs[0]);
  const [icone, setIcone] = useState(icones[0]);
  const [compteurs, setCompteurs] = useState<Record<string, number>>({});
  const [aSupprimer, setASupprimer] = useState<string | null>(null);

  useEffect(() => { void charger(); }, [charger]);
  useEffect(() => {
    void Promise.all(categories.map(async (categorie) => {
      const reponse = await notesService.lister({ page: 1, limite: 1, categorieId: categorie.id });
      return [categorie.id, reponse.pagination.total] as const;
    })).then((items) => setCompteurs(Object.fromEntries(items)));
  }, [categories]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Catégories</h1>
        <p className="page-subtitle">Un repère pour chaque sujet.</p>
      </div>

      <form onSubmit={async (e) => { e.preventDefault(); await creer({ nom, couleur, icone }); setNom(''); }} className="rounded-3xl bg-glass p-5 shadow-glass">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
          <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom de la catégorie" aria-label="Nom de la catégorie" className="field min-w-0" required />
          <button className="inline-flex items-center justify-center gap-2 rounded-2xl bouton-glass px-5 py-3 font-semibold"><IconPlus size={18} /> Ajouter</button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {couleurs.map((item) => <button type="button" key={item} onClick={() => setCouleur(item)} className={`h-9 w-9 rounded-full border-2 ${couleur === item ? 'border-white' : 'border-white/20'}`} style={{ backgroundColor: item }} />)}
          <div className="category-icon-picker flex rounded-2xl bg-white/10 p-1">
            {icones.map((item) => <button type="button" key={item} onClick={() => setIcone(item)} className={`rounded-xl p-2 ${icone === item ? 'bg-white/20' : ''}`}><IconeCategorie nom={item} /></button>)}
          </div>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => (
          <article key={c.id} className="rounded-3xl bg-glass p-5 shadow-glass">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ backgroundColor: c.couleur }}><IconeCategorie nom={c.icone} /></div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{c.nom}</p>
                  <p className="text-sm text-white/55">{compteurs[c.id] ?? 0} note(s)</p>
                </div>
              </div>
              <button title="Supprimer" aria-label={`Supprimer ${c.nom}`} onClick={() => setASupprimer(c.id)} className="rounded-xl p-2" style={{ color:'var(--danger)' }}><IconTrash size={18} /></button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="button button-secondary !min-h-8 !text-xs" onClick={() => navigate(`/categories/${c.id}`)}>Voir les notes</button>
              <button className="button button-secondary !min-h-8 !text-xs" onClick={() => navigate(`/notes/nouvelle?categorieId=${c.id}`)}>Nouvelle note</button>
              {couleurs.map((item) => <button type="button" key={item} onClick={() => void modifier(c.id, { couleur: item })} className="h-7 w-7 rounded-full border border-white/20" style={{ backgroundColor: item }} />)}
              <button onClick={() => void modifier(c.id, { icone: c.icone === 'Folder' ? 'Briefcase' : 'Folder' })} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1 text-xs"><IconDeviceFloppy size={14} /> Icone</button>
            </div>
          </article>
        ))}
      </div>
      <ConfirmDialog ouvert={!!aSupprimer} titre="Supprimer cette catégorie ?" description="Les notes seront conservées sous « Sans catégorie »." confirmation="Supprimer la catégorie" onAnnuler={() => setASupprimer(null)} onConfirmer={() => { if (aSupprimer) void supprimer(aSupprimer); setASupprimer(null); }} />
    </div>
  );
}
