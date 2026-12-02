import { IconArchive, IconDownload, IconFilter, IconLayoutGrid, IconList, IconTrash, IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExportDialog } from '../components/ExportDialog';
import { EmptyState } from '../components/EmptyState';
import { Loader } from '../components/Loader';
import { NoteCard } from '../components/NoteCard';
import { useCategoriesStore } from '../stores/categoriesStore';
import { useNotesStore } from '../stores/notesStore';
import { useTagsStore } from '../stores/tagsStore';
import { useUiStore } from '../stores/uiStore';
import { TriNotes, trierNotes } from '../utils/trierNotes';
import { notesService } from '../services/notes';

export function NotesPage({ favoris = false, archivees = false, corbeille = false }: { favoris?: boolean; archivees?: boolean; corbeille?: boolean }) {
  const navigate = useNavigate();
  const [paramsRecherche] = useSearchParams();
  const { notes, charger, chargerPlus, total, erreur, chargement, filtres, definirFiltres, favori, archiver, supprimer, restaurer, supprimerDefinitivement, epingler } = useNotesStore();
  const categories = useCategoriesStore((s) => s.categories);
  const chargerCategories = useCategoriesStore((s) => s.charger);
  const tags = useTagsStore((s) => s.tags);
  const chargerTags = useTagsStore((s) => s.charger);
  const { vue, definirVue } = useUiStore();
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const [tri, setTri] = useState<TriNotes>('date');
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [exportOuvert, setExportOuvert] = useState(false);
  const [modeSelection, setModeSelection] = useState(false);
  const [selectionnees, setSelectionnees] = useState<string[]>([]);
  const categorieId = paramsRecherche.get('categorieId') ?? undefined;
  const recherche = paramsRecherche.get('q') ?? undefined;
  const notesTriees = trierNotes(notes, tri);

  useEffect(() => { if (paramsRecherche.get('export') === '1') setExportOuvert(true); }, [paramsRecherche]);

  useEffect(() => {
    void chargerCategories();
    void chargerTags();
  }, [chargerCategories, chargerTags]);

  useEffect(() => {
    definirFiltres({ recherche, categorieId, tagId: undefined, favoris: favoris || undefined, archivees: corbeille ? undefined : archivees, corbeille: corbeille || undefined });
    void charger();
  }, [recherche, categorieId, favoris, archivees, corbeille, definirFiltres, charger]);

  const definirFiltreAvance = (filtre: Partial<typeof filtres>) => {
    definirFiltres(filtre);
    void charger();
  };

  const confirmerSuppression = () => {
    if (!aSupprimer) return;
    void supprimerDefinitivement(aSupprimer);
    setASupprimer(null);
  };

  const basculerSelection = (id: string) => setSelectionnees((actuelles) => actuelles.includes(id) ? actuelles.filter((item) => item !== id) : [...actuelles, id]);
  const actionGroupee = async (action: 'archive' | 'corbeille') => {
    const ids = [...selectionnees];
    if (!ids.length) return;
    const resultats = await Promise.allSettled(ids.map((id) => action === 'archive' ? notesService.archiver(id) : notesService.supprimer(id)));
    const reussites = resultats.filter((resultat) => resultat.status === 'fulfilled').length;
    if (reussites) toast.success(`${reussites} note${reussites > 1 ? 's' : ''} ${action === 'archive' ? archivees ? 'désarchivée' : 'archivée' : 'déplacée dans la corbeille'}${reussites > 1 ? 's' : ''}`);
    if (reussites !== ids.length) toast.error('Certaines notes n’ont pas pu être modifiées.');
    setSelectionnees([]);
    setModeSelection(false);
    await charger();
  };

  const titre = corbeille ? 'Corbeille' : favoris ? 'Favoris' : archivees ? 'Archives' : 'Toutes les notes';

  const fermerExport = () => {
    setExportOuvert(false);
    if (paramsRecherche.get('export') === '1') {
      const suivants = new URLSearchParams(paramsRecherche);
      suivants.delete('export');
      navigate({ search: suivants.toString() }, { replace: true });
    }
  };

  return (
    <div className="notes-page">
      <div className="notes-heading">
        <div><h1 className="page-title">{titre}</h1><p className="page-subtitle">{total} note{total > 1 ? 's' : ''}{recherche ? ` pour « ${recherche} »` : ''} · Épinglées en tête</p></div>
        <div className="notes-toolbar">
          {!corbeille && <button type="button" className="button button-secondary select-toggle" onClick={() => { setModeSelection(!modeSelection); setSelectionnees([]); }}>{modeSelection ? 'Terminer' : 'Sélectionner'}</button>}
          <select
            aria-label="Trier les notes"
            value={tri}
            onChange={(event) => setTri(event.target.value as TriNotes)}
            className="field"
          >
            <option value="date">Date de modification</option>
            <option value="titre">Titre</option>
            <option value="favoris">Favoris</option>
            <option value="couleur">Couleur</option>
            <option value="categorie">Categorie</option>
          </select>
          <div className="flex rounded-lg border p-0.5" style={{ borderColor:'var(--line)' }}>
            <button aria-label="Vue grille" title="Vue grille" onClick={() => definirVue('grille')} className={`icon-button !border-0 ${vue === 'grille' ? '!bg-[var(--accent-soft)]' : ''}`}><IconLayoutGrid size={18} /></button>
            <button aria-label="Vue liste" title="Vue liste" onClick={() => definirVue('liste')} className={`icon-button !border-0 ${vue === 'liste' ? '!bg-[var(--accent-soft)]' : ''}`}><IconList size={18} /></button>
          </div>
          {!corbeille && <button className="button button-secondary filter-toggle" aria-expanded={filtresOuverts} onClick={() => setFiltresOuverts(!filtresOuverts)}><IconFilter size={17} /><span className="filter-desktop-label">Filtres</span><span className="filter-mobile-label">Filtrer</span></button>}
          {!corbeille && <button type="button" data-export-trigger className="button button-secondary" aria-haspopup="dialog" aria-expanded={exportOuvert} onClick={() => setExportOuvert(true)}><IconDownload size={17} />Exporter</button>}
        </div>
      </div>

      {modeSelection && selectionnees.length > 0 && <div className="selection-bar"><span>{selectionnees.length} note{selectionnees.length > 1 ? 's' : ''} sélectionnée{selectionnees.length > 1 ? 's' : ''}</span><div><button className="button button-secondary" onClick={() => void actionGroupee('archive')}><IconArchive size={17} />{archivees ? 'Désarchiver' : 'Archiver'}</button><button className="button button-secondary" onClick={() => void actionGroupee('corbeille')}><IconTrash size={17} />Corbeille</button></div></div>}

      {!corbeille && filtresOuverts && (
        <div className="filters-panel surface">
          <div className="filters-panel-title"><h2>Filtres</h2><button className="icon-button" aria-label="Fermer les filtres" onClick={() => setFiltresOuverts(false)}><IconX size={19} /></button></div>
          <div className="filters-panel-fields">
          <select aria-label="Filtrer par catégorie" value={filtres.categorieId ?? ''} onChange={(e) => definirFiltreAvance({ categorieId: e.target.value || undefined })} className="field">
            <option value="">Toutes les categories</option>
            {categories.map((categorie) => <option key={categorie.id} value={categorie.id}>{categorie.nom}</option>)}
          </select>
          <select aria-label="Filtrer par tag" value={filtres.tagId ?? ''} onChange={(e) => definirFiltreAvance({ tagId: e.target.value || undefined })} className="field">
            <option value="">Tous les tags</option>
            {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.nom}</option>)}
          </select>
          <select aria-label="Filtrer par favoris" value={filtres.favoris === true ? 'true' : ''} onChange={(e) => definirFiltreAvance({ favoris: e.target.value === 'true' ? true : undefined })} className="field">
            <option value="">Toutes les notes</option>
            <option value="true">Favoris seulement</option>
          </select>
          <select aria-label="Filtrer par archivage" value={filtres.archivees === true ? 'true' : filtres.archivees === false ? 'false' : ''} onChange={(e) => definirFiltreAvance({ archivees: e.target.value === '' ? undefined : e.target.value === 'true' })} className="field">
            <option value="false">Notes actives</option>
            <option value="true">Archives seulement</option>
            <option value="">Actives et archives</option>
          </select>
          </div>
          <button className="button button-primary filters-apply" onClick={() => setFiltresOuverts(false)}>Afficher les résultats</button>
        </div>
      )}
      {!corbeille && (recherche || filtres.categorieId || filtres.tagId || filtres.favoris || filtres.archivees === true) && <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="muted">Filtres actifs</span>
        {recherche && <button className="button button-secondary !min-h-8 !px-2 !text-xs" onClick={() => navigate('/notes')}>Recherche « {recherche} » ×</button>}
        {filtres.categorieId && <button className="button button-secondary !min-h-8 !px-2 !text-xs" onClick={() => definirFiltreAvance({ categorieId: undefined })}>Catégorie {categories.find((c) => c.id === filtres.categorieId)?.nom ?? ''} ×</button>}
        {filtres.tagId && <button className="button button-secondary !min-h-8 !px-2 !text-xs" onClick={() => definirFiltreAvance({ tagId: undefined })}>Tag {tags.find((t) => t.id === filtres.tagId)?.nom ?? ''} ×</button>}
        {filtres.favoris && !favoris && <button className="button button-secondary !min-h-8 !px-2 !text-xs" onClick={() => definirFiltreAvance({ favoris: undefined })}>Favoris ×</button>}
        {filtres.archivees === true && !archivees && <button className="button button-secondary !min-h-8 !px-2 !text-xs" onClick={() => definirFiltreAvance({ archivees: false })}>Archives ×</button>}
        <button className="button button-ghost !min-h-8 !px-2 !text-xs" onClick={() => { navigate('/notes'); definirFiltres({ recherche: undefined, categorieId: undefined, tagId: undefined, favoris: undefined, archivees: false }); void charger(); }}>Effacer les filtres</button>
      </div>}

      {erreur && <div role="alert" className="surface flex items-center justify-between p-4"><span>{erreur}</span><button className="button button-secondary" onClick={() => void charger()}>Réessayer</button></div>}
      {chargement ? <Loader /> : notes.length === 0 && !erreur ? <EmptyState message={corbeille ? 'La corbeille est vide' : recherche || filtres.categorieId || filtres.tagId ? 'Aucun résultat. Modifiez vos filtres.' : 'Aucune note pour le moment'} /> : (
        <div className={`notes-grid ${vue === 'liste' ? 'list' : ''}`}>
          {notesTriees.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              corbeille={corbeille}
              liste={vue === 'liste'}
              selection={modeSelection}
              selectionne={selectionnees.includes(note.id)}
              onSelectionner={() => basculerSelection(note.id)}
              onOuvrir={() => modeSelection ? basculerSelection(note.id) : navigate(`/notes/${note.id}`)}
              onFavori={() => void favori(note.id)}
              onArchiver={() => void archiver(note.id)}
              onEpingler={() => void epingler(note.id)}
              onRestaurer={() => void restaurer(note.id)}
              onSupprimer={() => corbeille ? setASupprimer(note.id) : void supprimer(note.id)}
            />
          ))}
        </div>
      )}
      {notes.length < total && !chargement && <div className="text-center"><button className="button button-secondary" onClick={() => void chargerPlus()}>Charger plus</button></div>}
      <ConfirmDialog ouvert={!!aSupprimer} titre="Supprimer définitivement cette note ?" onAnnuler={() => setASupprimer(null)} onConfirmer={confirmerSuppression} />
      {exportOuvert && !corbeille && <ExportDialog onFermer={fermerExport} />}
    </div>
  );
}
