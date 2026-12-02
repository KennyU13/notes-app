import { IconAlertCircle, IconCheck, IconDownload, IconEye, IconFileCode, IconFileText, IconFileTypePdf, IconPaperclip, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { notesService } from '../services/notes';
import { Note } from '../types';
import { resumeNote } from '../utils/notePreview';

type Format = 'pdf' | 'markdown' | 'json';
type Etat = 'chargement-infos' | 'pret' | 'export' | 'succes' | 'erreur-infos' | 'erreur-export';

const formats = [
  { id: 'pdf', label: 'PDF', extension: 'pdf', description: 'Document mis en page pour lire, présenter ou imprimer', Icon: IconFileTypePdf },
  { id: 'markdown', label: 'Markdown', extension: 'md', description: 'Texte modifiable et réutilisable', Icon: IconFileText },
  { id: 'json', label: 'JSON', extension: 'json', description: 'Sauvegarde structurée des données', Icon: IconFileCode }
] as const;

const dateFichier = () => new Date().toISOString().slice(0, 10);
const dateAffichee = () => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());

export function ExportDialog({ onFermer }: { onFermer: () => void }) {
  const [format, setFormat] = useState<Format>('pdf');
  const [etat, setEtat] = useState<Etat>('chargement-infos');
  const [infos, setInfos] = useState<{ actives: number; archivees: number; apercu: Note | null } | null>(null);
  const fermerRef = useRef<HTMLButtonElement>(null);
  const dialogueRef = useRef<HTMLDivElement>(null);
  const onFermerRef = useRef(onFermer);
  onFermerRef.current = onFermer;

  useEffect(() => {
    const declencheur = document.activeElement as HTMLElement | null;
    const ancienneValeur = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    fermerRef.current?.focus();
    const clavier = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFermerRef.current();
      if (event.key !== 'Tab' || !dialogueRef.current) return;
      const elements = [...dialogueRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')];
      if (!elements.length) return;
      if (event.shiftKey && document.activeElement === elements[0]) { event.preventDefault(); elements.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === elements.at(-1)) { event.preventDefault(); elements[0].focus(); }
    };
    document.addEventListener('keydown', clavier);
    return () => {
      document.removeEventListener('keydown', clavier);
      document.body.style.overflow = ancienneValeur;
      if (declencheur?.isConnected) declencheur.focus();
      else document.querySelector<HTMLElement>('[data-export-trigger]')?.focus();
    };
  }, []);

  const chargerInfos = async () => {
    setEtat('chargement-infos');
    try {
      const [actives, archivees, premier] = await Promise.all([
        notesService.lister({ page: 1, limite: 1, archivees: false }),
        notesService.lister({ page: 1, limite: 1, archivees: true }),
        notesService.lister({ page: 1, limite: 1 })
      ]);
      setInfos({ actives: actives.pagination.total, archivees: archivees.pagination.total, apercu: premier.items[0] ?? null });
      setEtat('pret');
    } catch { setEtat('erreur-infos'); }
  };

  useEffect(() => { void chargerInfos(); }, []);

  const telecharger = async () => {
    if (!infos || infos.actives + infos.archivees === 0) return;
    setEtat('export');
    try {
      const reponse = await notesService.exporter(format);
      const extension = formats.find((item) => item.id === format)!.extension;
      const lien = document.createElement('a');
      const url = URL.createObjectURL(reponse.data);
      lien.href = url;
      lien.download = `notes-app-export-${dateFichier()}.${extension}`;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setEtat('succes');
    } catch { setEtat('erreur-export'); }
  };

  const choisi = formats.find((item) => item.id === format)!;
  const total = (infos?.actives ?? 0) + (infos?.archivees ?? 0);
  const fichier = `notes-app-export-${dateFichier()}.${choisi.extension}`;
  const vide = infos !== null && total === 0;

  return createPortal(<div className="export-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onFermer(); }}>
    <div ref={dialogueRef} className="export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-title" aria-describedby={infos && !vide ? 'export-description' : undefined}>
      <div className="export-handle" aria-hidden="true" />
      <header className="export-header"><span className="export-title-icon"><IconDownload size={21} /></span><h2 id="export-title">Exporter mes notes</h2><button ref={fermerRef} className="export-close" type="button" aria-label="Fermer la fenêtre d’exportation" onClick={onFermer}><IconX size={21} /></button></header>
      <div className="export-scroll">
        {etat === 'chargement-infos' && <div className="export-state" role="status"><span className="export-spinner" /><p>Préparation de l’export…</p></div>}
        {etat === 'erreur-infos' && <div className="export-state" role="alert"><IconAlertCircle size={28} /><h3>Impossible de préparer l’export</h3><p>Le nombre de notes n’a pas pu être chargé.</p><button className="button button-secondary" onClick={() => void chargerInfos()}>Réessayer</button></div>}
        {infos && etat !== 'chargement-infos' && etat !== 'erreur-infos' && (vide ? <div className="export-state" role="status"><IconFileText size={28} /><h3>Aucune note à exporter</h3><p>Créez une note pour pouvoir la télécharger. Les notes dans la corbeille sont exclues.</p></div> : <>
          <div className="export-summary" id="export-description"><div><IconFileText size={18} /><strong>{total} note{total > 1 ? 's' : ''} à exporter</strong><span className="export-summary-counts">{infos.actives} active{infos.actives > 1 ? 's' : ''} · {infos.archivees} archivée{infos.archivees > 1 ? 's' : ''} · Corbeille exclue</span></div><p>Les filtres affichés à l’écran ne modifient pas l’export actuel.</p></div>
          <fieldset className="export-formats"><legend>Format du fichier</legend><div className="export-format-grid">{formats.map(({ id, label, description, Icon }) => <label key={id} className={`export-format ${format === id ? 'selected' : ''}`}><input type="radio" name="export-format" value={id} checked={format === id} onChange={() => { setFormat(id); if (etat === 'succes' || etat === 'erreur-export') setEtat('pret'); }} /><span className="export-format-top"><Icon size={19} /><strong>{label}</strong><span className="export-radio" /></span><span className="export-format-description">{description}</span></label>)}</div></fieldset>
          <section className="export-preview" aria-label="Aperçu du fichier"><div className="export-preview-head"><span><IconEye size={17} />{fichier}</span><span>{dateAffichee()} · {total} note{total > 1 ? 's' : ''}</span></div><div className="export-preview-body"><span>Extrait inclus :</span><strong>{infos.apercu?.titre ?? 'Mes notes'}</strong>{infos.apercu?.categorie && <span className="export-preview-category">{infos.apercu.categorie.nom}</span>}<p>{infos.apercu ? resumeNote(infos.apercu.contenu).slice(0, 120) : ''}</p></div></section>
          <div className="export-attachment-note"><IconPaperclip size={18} /><span>Les pièces jointes sont listées par nom, mais leurs fichiers ne sont pas inclus.</span></div>
          {etat === 'export' && <div className="export-feedback" role="status"><span className="export-spinner" />Création du fichier en cours…</div>}
          {etat === 'succes' && <div className="export-feedback success" role="status"><IconCheck size={19} />Fichier téléchargé : {fichier}</div>}
          {etat === 'erreur-export' && <div className="export-feedback error" role="alert"><IconAlertCircle size={19} /><span>Le téléchargement a échoué. Vos notes sont conservées.</span><button type="button" onClick={() => void telecharger()}>Réessayer</button></div>}
        </>)}
      </div>
      <footer className="export-footer"><button className="button button-secondary" onClick={onFermer}>{etat === 'succes' || vide ? 'Fermer' : 'Annuler'}</button>{!vide && <button className="button button-primary" disabled={!infos || etat === 'export' || etat === 'chargement-infos' || etat === 'erreur-infos'} onClick={() => void telecharger()}><IconDownload size={18} />{etat === 'export' ? 'Export en cours…' : etat === 'succes' ? 'Télécharger à nouveau' : `Télécharger le ${choisi.label}`}</button>}</footer>
    </div>
  </div>, document.body);
}
