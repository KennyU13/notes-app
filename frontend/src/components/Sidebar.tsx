import { IconArchive, IconCategory, IconDownload, IconHome, IconNotebook, IconNote, IconPlus, IconSearch, IconStar, IconTrash, IconUser, IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { statistiquesService, StatistiquesGlobales } from '../services/statistiques';
import { useUiStore } from '../stores/uiStore';

const links = [
  { to: '/', label: 'Accueil', Icon: IconHome, compteur: null },
  { to: '/notes', label: 'Toutes les notes', Icon: IconNote, compteur: 'notes' },
  { to: '/notes/favorites', label: 'Favoris', Icon: IconStar, compteur: 'favoris' },
  { to: '/categories', label: 'Catégories', Icon: IconCategory, compteur: 'categories' },
  { to: '/notes/archivees', label: 'Archives', Icon: IconArchive, compteur: 'archivees' },
  { to: '/notes/corbeille', label: 'Corbeille', Icon: IconTrash, compteur: 'corbeille' }
] as const;

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const ouverte = useUiStore((s) => s.sidebarOuverte);
  const basculer = useUiStore((s) => s.basculerSidebar);
  const [compteurs, setCompteurs] = useState<StatistiquesGlobales | null>(null);
  useEffect(() => { void statistiquesService.globales().then(setCompteurs).catch(() => undefined); }, [location.pathname]);
  const fermer = () => { if (ouverte) basculer(); };

  return <>
    {ouverte && <button type="button" aria-label="Fermer le menu" className="sidebar-backdrop" onClick={fermer} />}
    <aside className={`app-sidebar ${ouverte ? 'open' : ''}`}>
      <div className="app-brand"><span className="app-brand-mark"><IconNotebook size={19} /></span><span className="brand-text">Notes App</span>
        <button className="sidebar-close" aria-label="Fermer le menu" onClick={fermer}><IconX size={20} /></button>
      </div>
      <button className="button button-primary sidebar-new" onClick={() => { fermer(); navigate('/notes/nouvelle'); }}><IconPlus size={19} /><span>Nouvelle note</span></button>
      <nav aria-label="Navigation principale" className="sidebar-nav">
        {links.map(({ to, label, Icon, compteur }) => <NavLink key={to} end={to === '/' || to === '/notes'} to={to} onClick={fermer} title={label} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Icon size={19} stroke={1.8} /><span className="nav-text">{label}</span>
          {compteur && compteurs && <span className="nav-count">{compteurs[compteur]}</span>}
        </NavLink>)}
        <button type="button" className="nav-item" onClick={() => { fermer(); window.dispatchEvent(new Event('open-notes-search')); }}><IconSearch size={19} /><span className="nav-text">Recherche et filtres</span></button>
      </nav>
      <div className="sidebar-bottom">
        <button type="button" className="nav-item" onClick={() => { fermer(); navigate('/notes?export=1'); }}><IconDownload size={19} /><span className="nav-text">Exporter les notes</span></button>
        <NavLink to="/profil" onClick={fermer} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><IconUser size={19} /><span className="nav-text">Profil</span></NavLink>
      </div>
    </aside>
  </>;
}
