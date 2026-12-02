import { IconDots, IconHome, IconNote, IconPlus, IconSearch } from '@tabler/icons-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useUiStore } from '../stores/uiStore';

const mobile = [
  { to: '/', label: 'Accueil', Icon: IconHome },
  { to: '/notes', label: 'Notes', Icon: IconNote },
  { to: '/notes/nouvelle', label: 'Ajouter', Icon: IconPlus },
];
export function Layout() {
  const location = useLocation();
  const toggle = useUiStore((s) => s.basculerSidebar);
  const editing = location.pathname === '/notes/nouvelle' || /^\/notes\/[^/]+$/.test(location.pathname) && !['favorites','archivees','corbeille'].includes(location.pathname.split('/')[2]);
  const notesScreen = location.pathname === '/notes' || ['/notes/favorites', '/notes/archivees', '/notes/corbeille'].includes(location.pathname);
  return <div className={`app-shell ${editing ? 'editing' : ''} ${notesScreen ? 'notes-screen' : ''}`}>
    <Sidebar />
    <main className="app-main"><Header /><div className="app-content"><Outlet /></div></main>
    <nav aria-label="Navigation mobile" className="mobile-nav">
      {mobile.map(({ to, label, Icon }) => <NavLink key={to} end={to === '/' || to === '/notes'} to={to} className={({isActive}) => isActive ? 'active' : ''}><Icon size={20} /><span>{label}</span></NavLink>)}
      <button type="button" aria-label="Rechercher" onClick={() => window.dispatchEvent(new Event('open-notes-search'))}><IconSearch size={20} /><span>Recherche</span></button>
      <button type="button" onClick={toggle}><IconDots size={20} /><span>Plus</span></button>
    </nav>
  </div>;
}
