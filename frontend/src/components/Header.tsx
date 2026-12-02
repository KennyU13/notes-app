import { IconLayoutSidebarLeftExpand, IconLogout, IconMoonStars, IconNotebook, IconSun } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { SearchBar } from './SearchBar';
import { useAuthStore } from '../stores/authStore';
import { useUiStore } from '../stores/uiStore';

export function Header() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.utilisateur);
  const logout = useAuthStore((s) => s.deconnexion);
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.basculerTheme);
  const toggleSidebar = useUiStore((s) => s.basculerSidebar);
  return <header className="app-header">
    <div className="mobile-brand"><span className="app-brand-mark"><IconNotebook size={18} /></span><span>Notes App</span></div>
    <button className="icon-button tablet-sidebar-toggle" aria-label="Ouvrir le menu" onClick={toggleSidebar}><IconLayoutSidebarLeftExpand size={21} /></button>
    <SearchBar />
    <div className="header-utilities">
      <button className="icon-button" aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'} onClick={toggleTheme}>{theme === 'dark' ? <IconSun size={19} /> : <IconMoonStars size={19} />}</button>
      <button className="icon-button" title="Profil" aria-label="Ouvrir le profil" onClick={() => navigate('/profil')}>{user?.photoProfil ? <img src={user.photoProfil} alt="" className="h-7 w-7 rounded-full object-cover" /> : <span className="font-semibold">{user?.prenom?.[0] || 'P'}</span>}</button>
      <button className="icon-button" aria-label="Se déconnecter" onClick={() => void logout()}><IconLogout size={18} /></button>
    </div>
  </header>;
}
