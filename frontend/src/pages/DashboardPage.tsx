import { IconArchive, IconCategory, IconNote, IconPinned, IconStar } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { StatsCard } from '../components/StatsCard';
import { notesService } from '../services/notes';
import { statistiquesService, StatistiquesGlobales } from '../services/statistiques';
import { useCategoriesStore } from '../stores/categoriesStore';
import { useNotesStore } from '../stores/notesStore';
import { Note } from '../types';
import { resumeNote } from '../utils/notePreview';

export function DashboardPage() {
  const navigate = useNavigate();
  const prenom = useAuthStore((s) => s.utilisateur?.prenom);
  const { charger } = useNotesStore();
  const creer = useNotesStore((s) => s.creer);
  const [noteRapide, setNoteRapide] = useState('');
  const { categories, charger: chargerCategories } = useCategoriesStore();
  const [stats, setStats] = useState<StatistiquesGlobales>({ notes: 0, favoris: 0, archivees: 0, epinglees: 0, corbeille: 0, categories: 0 });
  const [recentes, setRecentes] = useState<Note[]>([]);
  const [compteursCategories, setCompteursCategories] = useState<Record<string, number>>({});

  useEffect(() => {
    void charger();
    void chargerCategories();
    void statistiquesService.globales().then(setStats);
    void notesService.lister({ page: 1, limite: 3, archivees: false }).then((reponse) => setRecentes(reponse.items));
  }, [charger, chargerCategories]);

  useEffect(() => {
    void Promise.all(categories.map(async (categorie) => {
      const reponse = await notesService.lister({ page: 1, limite: 1, categorieId: categorie.id });
      return [categorie.id, reponse.pagination.total] as const;
    })).then((items) => setCompteursCategories(Object.fromEntries(items)));
  }, [categories]);

  return <div className="dashboard-page">
    <div className="dashboard-heading">
      <div><h1 className="page-title"><span className="desktop-greeting">Bonjour{prenom ? `, ${prenom}` : ''}</span><span className="mobile-greeting">Accueil</span></h1><p className="page-subtitle desktop-greeting">Reprenez une note récente ou capturez une nouvelle idée.</p></div>
      <button className="button button-primary" onClick={() => navigate('/notes/nouvelle')}>+&nbsp; Nouvelle note</button>
    </div>

    <form className="dashboard-quick surface" onSubmit={async (event) => {
      event.preventDefault();
      const contenu = noteRapide.trim();
      if (!contenu) return;
      const note = await creer({ titre: contenu.slice(0, 60), contenu });
      setNoteRapide('');
      navigate(`/notes/${note.id}`);
    }}>
      <label htmlFor="quick-note">Note rapide</label>
      <div><input id="quick-note" className="field" placeholder="Capturer une idée…" value={noteRapide} onChange={(event) => setNoteRapide(event.target.value)} /><button className="button button-primary" disabled={!noteRapide.trim()}>Ajouter</button></div>
    </form>

    <section className="dashboard-stats" aria-label="Vue d’ensemble">
      <h2 className="dashboard-mobile-section-title">Vue d’ensemble</h2>
      <StatsCard titre="Notes actives" valeur={stats.notes} Icone={IconNote} />
      <StatsCard titre="Favoris" valeur={stats.favoris} Icone={IconStar} />
      <StatsCard titre="Épinglées" valeur={stats.epinglees} Icone={IconPinned} />
      <StatsCard titre="Archives" valeur={stats.archivees} Icone={IconArchive} />
      <StatsCard titre="Catégories" valeur={stats.categories} Icone={IconCategory} className="stats-category" />
    </section>

    <div className="dashboard-body">
      <section className="dashboard-recent">
        <h2>Récemment modifiées</h2>
        <div className="dashboard-list">
          {recentes.map((note) => <button key={note.id} onClick={() => navigate(`/notes/${note.id}`)} className="dashboard-recent-item">
            <span className="dashboard-recent-copy"><strong>{note.titre}</strong><span>{resumeNote(note.contenu)}</span></span>
            {note.categorie && <span className="dashboard-category-badge" style={{ backgroundColor: `${note.categorie.couleur}24`, color: note.categorie.couleur }}>{note.categorie.nom}</span>}
            <time dateTime={note.updatedAt}>{new Date(note.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
          </button>)}
          {!recentes.length && <p className="muted p-4">Aucune note récente.</p>}
        </div>
      </section>
      <section className="dashboard-categories">
        <h2>Catégories</h2>
        <div className="dashboard-category-list">
          {categories.slice(0, 5).map((categorie) => <button key={categorie.id} onClick={() => navigate(`/categories/${categorie.id}`)} className="dashboard-category-item">
            <span className="dashboard-category-icon" style={{ backgroundColor: `${categorie.couleur}24`, color: categorie.couleur }}><IconCategory size={19} /></span>
            <strong>{categorie.nom}</strong><span>{compteursCategories[categorie.id] ?? 0}</span>
          </button>)}
          {!categories.length && <p className="muted p-4">Aucune catégorie créée.</p>}
        </div>
      </section>
    </div>
  </div>;
}
