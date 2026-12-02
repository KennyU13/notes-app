import { IconArchive, IconDotsVertical, IconPinned, IconRestore, IconStar, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { Note } from '../types';
import { progressionTaches, resumeNote } from '../utils/notePreview';

export function NoteCard({ note, onOuvrir, onFavori, onArchiver, onSupprimer, onEpingler, onRestaurer, corbeille = false, liste = false, selection = false, selectionne = false, onSelectionner }: {
  note: Note;
  onOuvrir: () => void;
  onFavori: () => void;
  onArchiver: () => void;
  onSupprimer: () => void;
  onEpingler?: () => void;
  onRestaurer?: () => void;
  corbeille?: boolean;
  liste?: boolean;
  selection?: boolean;
  selectionne?: boolean;
  onSelectionner?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const progression = progressionTaches(note.contenu);
  const date = new Date(note.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  return <article className={`note-card ${liste ? 'list' : ''}`} style={{ borderTopColor: note.couleur }}>
    <div className="note-card-top">
      {selection ? <label className="note-select"><input type="checkbox" checked={selectionne} onChange={onSelectionner} aria-label={`Sélectionner ${note.titre}`} /><span>Sélectionner</span></label> : <span className="note-pin-label">{note.estEpinglee && !corbeille ? <><IconPinned size={15} />Épinglée</> : null}</span>}
      {!selection &&
      <div className="note-actions relative">
        {corbeille ? <>
          <button title="Restaurer" aria-label="Restaurer" onClick={onRestaurer}><IconRestore size={19} /></button>
          <button title="Supprimer définitivement" aria-label="Supprimer définitivement" onClick={onSupprimer}><IconTrash size={19} /></button>
        </> : <>
          <button title="Favori" aria-label={note.estFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} className={note.estFavorite ? 'active' : ''} onClick={onFavori}><IconStar size={19} fill={note.estFavorite ? 'currentColor' : 'none'} /></button>
          <button title="Plus d’actions" aria-label={`Plus d’actions pour ${note.titre}`} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><IconDotsVertical size={19} /></button>
          {menuOpen && <div className="note-menu">
            <button onClick={() => { setMenuOpen(false); onEpingler?.(); }}><IconPinned size={17} />{note.estEpinglee ? 'Désépingler' : 'Épingler'}</button>
            <button onClick={() => { setMenuOpen(false); onArchiver(); }}><IconArchive size={17} />{note.estArchivee ? 'Désarchiver' : 'Archiver'}</button>
            <button onClick={() => { setMenuOpen(false); onSupprimer(); }} style={{ color: 'var(--danger)' }}><IconTrash size={17} />Mettre à la corbeille</button>
          </div>}
        </>}
      </div>
      }
    </div>
    <button type="button" onClick={onOuvrir} disabled={corbeille} className="note-card-content">
      <h2>{note.titre}</h2>
      <p>{resumeNote(note.contenu) || 'Note vide'}</p>
    </button>
    {progression.total > 0 && <div className="note-task-count">{progression.terminees}/{progression.total} tâches terminées</div>}
    <div className="note-card-footer">
      <div className="note-card-meta">
        {note.categorie ? <span className="note-category" style={{ backgroundColor: `${note.categorie.couleur}24`, color: note.categorie.couleur }}>{note.categorie.nom}</span> : <span className="muted text-xs">Sans catégorie</span>}
        {note.tags?.slice(0, 2).map(({ tag }) => <span key={tag.id} className="note-tag">#{tag.nom}</span>)}
        {note.tags?.length > 2 && <span className="note-tag">+{note.tags.length - 2}</span>}
        {!!note.piecesJointes?.length && <span className="note-tag">{note.piecesJointes.length} pièce(s)</span>}
      </div>
      <time dateTime={note.updatedAt}>{date}</time>
    </div>
  </article>;
}
