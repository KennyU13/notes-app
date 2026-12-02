import { IconArrowRight, IconHome, IconPlus, IconSearch, IconX } from '@tabler/icons-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { notesService } from '../services/notes';
import { Note } from '../types';

export function SearchBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const precedentRef = useRef<HTMLElement | null>(null);
  const [value, setValue] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const [resultats, setResultats] = useState<Note[]>([]);
  const raccourci = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

  useEffect(() => {
    if (location.pathname === '/notes') setValue(new URLSearchParams(location.search).get('q') ?? '');
  }, [location.pathname, location.search]);

  const ouvrir = () => {
    precedentRef.current = document.activeElement as HTMLElement | null;
    setOuvert(true);
  };
  const fermer = () => {
    setOuvert(false);
    requestAnimationFrame(() => precedentRef.current?.focus());
  };

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        ouvrir();
      } else if (event.key === 'Escape') {
        setOuvert(false);
      }
    };
    const mobile = () => ouvrir();
    window.addEventListener('keydown', shortcut);
    window.addEventListener('open-notes-search', mobile);
    return () => {
      window.removeEventListener('keydown', shortcut);
      window.removeEventListener('open-notes-search', mobile);
    };
  }, []);

  useEffect(() => {
    if (ouvert) requestAnimationFrame(() => inputRef.current?.focus());
  }, [ouvert]);

  useEffect(() => {
    if (!ouvert || !value.trim()) { setResultats([]); return; }
    let actif = true;
    const timer = window.setTimeout(() => {
      void notesService.lister({ recherche: value.trim(), archivees: false, page: 1, limite: 5 })
        .then((reponse) => { if (actif) setResultats(reponse.items); })
        .catch(() => { if (actif) setResultats([]); });
    }, 250);
    return () => { actif = false; window.clearTimeout(timer); };
  }, [value, ouvert]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(value.trim() ? `/notes?q=${encodeURIComponent(value.trim())}` : '/notes');
    fermer();
  };

  const aller = (chemin: string) => { navigate(chemin); fermer(); };

  return <>
    <form onSubmit={submit} role="search" className="global-search">
      <IconSearch size={19} aria-hidden="true" />
      <input aria-label="Rechercher une note" value={value} onChange={(event) => setValue(event.target.value)} onFocus={ouvrir} placeholder="Rechercher par titre, contenu ou #tag…" />
      <kbd>{raccourci}</kbd>
    </form>
    <button type="button" className="mobile-search-trigger icon-button" aria-label="Rechercher" onClick={ouvrir}><IconSearch size={19} /></button>
    {ouvert && createPortal(<div className="search-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) fermer(); }}>
      <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Recherche rapide">
        <form onSubmit={submit} className="search-dialog-form">
          <IconSearch size={21} aria-hidden="true" />
          <input ref={inputRef} aria-label="Rechercher par titre ou contenu" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Rechercher une note…" />
          <button type="button" className="icon-button" aria-label="Fermer la recherche" onClick={fermer}><IconX size={20} /></button>
        </form>
        <div className="search-dialog-content">
          {value.trim() ? <>
            <p className="search-section-label">Résultats rapides</p>
            {resultats.map((note) => <button key={note.id} type="button" onClick={() => aller(`/notes/${note.id}`)} className="search-result"><span className="truncate">{note.titre}</span><IconArrowRight size={17} /></button>)}
            {!resultats.length && <p className="muted px-3 py-4 text-sm">Aucune note trouvée.</p>}
            <button type="button" onClick={() => aller(`/notes?q=${encodeURIComponent(value.trim())}`)} className="search-result font-semibold">Voir tous les résultats <IconArrowRight size={17} /></button>
          </> : <>
            <p className="search-section-label">Accès rapide</p>
            <button type="button" className="search-result" onClick={() => aller('/')}><span className="flex items-center gap-3"><IconHome size={18} /> Accueil</span><IconArrowRight size={17} /></button>
            <button type="button" className="search-result" onClick={() => aller('/notes/nouvelle')}><span className="flex items-center gap-3"><IconPlus size={18} /> Nouvelle note</span><IconArrowRight size={17} /></button>
          </>}
        </div>
      </div>
    </div>, document.body)}
  </>;
}
