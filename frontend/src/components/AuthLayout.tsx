import { zodResolver } from '@hookform/resolvers/zod';
import { IconEye, IconEyeOff, IconNotebook } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuthStore } from '../stores/authStore';

const loginSchema = z.object({ email: z.string().email('Saisissez une adresse e-mail valide.'), motDePasse: z.string().min(8, 'Saisissez au moins 8 caractères.') });
const signupSchema = loginSchema.extend({ prenom: z.string().trim().min(1, 'Saisissez votre prénom.'), nom: z.string().trim().min(1, 'Saisissez votre nom.') });
type Login = z.infer<typeof loginSchema>;
type Signup = z.infer<typeof signupSchema>;

export function AuthLayout({ inscription = false }: { inscription?: boolean }) {
  const navigate = useNavigate();
  const connecter = useAuthStore((s) => s.connexion);
  const inscrire = useAuthStore((s) => s.inscription);
  const login = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const { reset: viderConnexion } = login;
  const signup = useForm<Signup>({ resolver: zodResolver(signupSchema) });
  const [loginVisible, setLoginVisible] = useState(false);
  const [signupVisible, setSignupVisible] = useState(false);
  const [aide, setAide] = useState(false);
  const [enCours, setEnCours] = useState<'login' | 'signup' | null>(null);

  useEffect(() => {
    if (inscription) return;
    const intervalle = window.setInterval(() => {
      if (enCours !== 'login') viderConnexion({ email: '', motDePasse: '' });
    }, 30000);
    return () => window.clearInterval(intervalle);
  }, [inscription, enCours, viderConnexion]);

  const soumettreLogin = login.handleSubmit(async ({ email, motDePasse }) => {
    setEnCours('login');
    try { await connecter(email, motDePasse); navigate('/'); } finally { setEnCours(null); }
  });
  const soumettreSignup = signup.handleSubmit(async ({ email, motDePasse, prenom, nom }) => {
    setEnCours('signup');
    try { await inscrire({ email, motDePasse, prenom, nom }); navigate('/'); } finally { setEnCours(null); }
  });
  return <main className="auth-page"><div className="auth-grid">
    {!inscription ? <section className="auth-card" aria-labelledby="connexion-title">
      <div className="auth-brand"><span className="auth-brand-mark"><IconNotebook size={20} /></span><strong>Notes App</strong></div>
      <h1 id="connexion-title">Connexion</h1>
      <p className="auth-subtitle">Retrouvez vos cours, projets et listes personnelles.</p>
      <form aria-label="Connexion" onSubmit={soumettreLogin} noValidate>
        <label htmlFor="login-email">Adresse e-mail</label>
        <input id="login-email" type="email" autoComplete="email" placeholder="Adresse e-mail" className="field auth-input" aria-invalid={!!login.formState.errors.email} {...login.register('email')} />
        {login.formState.errors.email && <p role="alert" className="auth-error">{login.formState.errors.email.message}</p>}
        <div className="auth-label-row"><label htmlFor="login-password">Mot de passe</label><button type="button" className="auth-link" onClick={() => setAide(!aide)} aria-expanded={aide}>Mot de passe oublié ?</button></div>
        <div className="auth-password"><input id="login-password" type={loginVisible ? 'text' : 'password'} autoComplete="current-password" placeholder="Mot de passe" className="field auth-input" aria-invalid={!!login.formState.errors.motDePasse} {...login.register('motDePasse')} /><button type="button" aria-label={loginVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setLoginVisible(!loginVisible)}>{loginVisible ? <IconEyeOff size={19} /> : <IconEye size={19} />}</button></div>
        {login.formState.errors.motDePasse && <p role="alert" className="auth-error">{login.formState.errors.motDePasse.message}</p>}
        {aide && <p className="auth-help">La réinitialisation du mot de passe par e-mail n’est pas encore disponible.</p>}
        <button type="submit" className="button button-primary auth-submit" disabled={enCours !== null}>{enCours === 'login' ? 'Connexion en cours…' : 'Se connecter'}</button>
        <button type="button" className="button button-secondary auth-create-link" onClick={() => navigate('/inscription')}>Créer un compte</button>
      </form>
    </section> : <section className="auth-card" aria-labelledby="inscription-title">
      <div className="auth-brand"><span className="auth-brand-mark"><IconNotebook size={20} /></span><strong>Notes App</strong></div>
      <h1 id="inscription-title">Créer un compte</h1>
      <p className="auth-subtitle">Synchronisez vos notes entre téléphone et ordinateur.</p>
      <form aria-label="Créer un compte" onSubmit={soumettreSignup} noValidate>
        <div className="auth-name-grid"><div><label htmlFor="signup-prenom">Prénom</label><input id="signup-prenom" autoComplete="given-name" placeholder="Prénom" className="field auth-input" aria-invalid={!!signup.formState.errors.prenom} {...signup.register('prenom')} />{signup.formState.errors.prenom && <p role="alert" className="auth-error">{signup.formState.errors.prenom.message}</p>}</div><div><label htmlFor="signup-nom">Nom</label><input id="signup-nom" autoComplete="family-name" placeholder="Nom" className="field auth-input" aria-invalid={!!signup.formState.errors.nom} {...signup.register('nom')} />{signup.formState.errors.nom && <p role="alert" className="auth-error">{signup.formState.errors.nom.message}</p>}</div></div>
        <label htmlFor="signup-email">Adresse e-mail</label>
        <input id="signup-email" type="email" autoComplete="email" placeholder="camille.laurent@exemple.fr" className="field auth-input" aria-invalid={!!signup.formState.errors.email} {...signup.register('email')} />
        {signup.formState.errors.email && <p role="alert" className="auth-error">{signup.formState.errors.email.message}</p>}
        <label htmlFor="signup-password">Mot de passe</label>
        <div className="auth-password"><input id="signup-password" type={signupVisible ? 'text' : 'password'} autoComplete="new-password" placeholder="Minimum 8 caractères" className="field auth-input" aria-invalid={!!signup.formState.errors.motDePasse} {...signup.register('motDePasse')} /><button type="button" aria-label={signupVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setSignupVisible(!signupVisible)}>{signupVisible ? <IconEyeOff size={19} /> : <IconEye size={19} />}</button></div>
        {signup.formState.errors.motDePasse && <p role="alert" className="auth-error">{signup.formState.errors.motDePasse.message}</p>}
        <button type="submit" className="button button-primary auth-submit" disabled={enCours !== null}>{enCours === 'signup' ? 'Création en cours…' : 'Créer mon espace'}</button>
      </form>
      <button type="button" className="auth-return-link" onClick={() => navigate('/connexion')}>Déjà un compte ? Se connecter</button>
    </section>}
  </div></main>;
}
