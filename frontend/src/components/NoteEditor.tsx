import { IconArrowLeft, IconBold, IconCheck, IconDeviceFloppy, IconFileText, IconH2, IconLink, IconList, IconPlus } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { Categorie, Note } from '../types';
import { useAuthStore } from '../stores/authStore';

const couleurs = ['#4338ca', '#0891b2', '#16a34a', '#d97706', '#dc2626', '#a855f7'];
type FormDataNote = { titre: string; contenu: string; couleur: string; categorieId: string; tags: string[] };
type Mode = 'écriture' | 'aperçu' | 'scindée';
const templates = {
  'Compte rendu': { titre: 'Compte rendu — ', contenu: '## Participants\n\n## Décisions\n\n## Prochaines étapes\n- [ ] ' },
  'Fiche de révision': { titre: 'Fiche de révision — ', contenu: '## Notions clés\n\n## À retenir\n\n- [ ] Réviser ce chapitre' },
  'Liste de tâches': { titre: 'Liste de tâches', contenu: '## Priorités\n- [ ] Première tâche\n- [ ] Deuxième tâche' }
};

function contenuApercu(ligne: string, index: number) {
  if (ligne.startsWith('### ')) return <h4 key={index}>{ligne.slice(4)}</h4>;
  if (ligne.startsWith('## ')) return <h3 key={index}>{ligne.slice(3)}</h3>;
  if (ligne.startsWith('# ')) return <h2 key={index}>{ligne.slice(2)}</h2>;
  if (/^- \[[ xX]\] /.test(ligne)) return <p key={index} className="preview-list">{ligne[3].toLowerCase() === 'x' ? '☑' : '☐'} {ligne.slice(6)}</p>;
  if (ligne.startsWith('- ')) return <p key={index} className="preview-list">• {ligne.slice(2)}</p>;
  if (!ligne.trim()) return <div key={index} className="preview-space" />;
  return <p key={index}>{ligne.replace(/\*\*/g, '')}</p>;
}

export function NoteEditor({ note, categories, onEnregistrer, onRetour, initialCategorieId = '' }: {
  note?: Note | null;
  categories: Categorie[];
  initialCategorieId?: string;
  onRetour: () => void;
  onEnregistrer: (payload: { titre: string; contenu: string; couleur: string; categorieId?: string | null; tags: string[]; fichiers?: File[] }) => Promise<void>;
}) {
  const userId = useAuthStore((s) => s.utilisateur?.id ?? 'local');
  const key = `notes-draft:${userId}:${note?.id ?? 'nouvelle'}`;
  const [form, setForm] = useState<FormDataNote>({ titre: '', contenu: '', couleur: couleurs[0], categorieId: initialCategorieId, tags: [] });
  const [tag, setTag] = useState('');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [status, setStatus] = useState<'repos' | 'local' | 'erreur' | 'envoi'>('repos');
  const [mode, setMode] = useState<Mode>(() => typeof window !== 'undefined' && window.innerWidth < 768 ? 'écriture' : 'scindée');
  const [showOptions, setShowOptions] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const initial: FormDataNote = note ? {
      titre: note.titre, contenu: note.contenu, couleur: note.couleur, categorieId: note.categorieId ?? '',
      tags: note.tags?.map(({ tag }) => tag.nom) ?? []
    } : { titre: '', contenu: '', couleur: couleurs[0], categorieId: initialCategorieId, tags: [] };
    setForm(initial);
    setStatus('repos');
    try { setHasDraft(Boolean(localStorage.getItem(key))); } catch { setHasDraft(false); }
  }, [note, initialCategorieId, key]);

  const update = (changes: Partial<FormDataNote>) => {
    const next = { ...form, ...changes };
    setForm(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setStatus('local'); } catch { setStatus('erreur'); }
  };
  const recover = () => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setForm(JSON.parse(saved));
      setHasDraft(false);
      setStatus('local');
    } catch { setStatus('erreur'); }
  };
  const insert = (before: string, after = '') => {
    const input = editorRef.current;
    if (!input) { setMode('écriture'); return; }
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = form.contenu.slice(start, end);
    update({ contenu: form.contenu.slice(0, start) + before + selected + after + form.contenu.slice(end) });
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + before.length, end + before.length); });
  };
  const addTag = () => {
    const clean = tag.trim().replace(/^#/, '').toLowerCase();
    if (clean && !form.tags.includes(clean)) update({ tags: [...form.tags, clean] });
    setTag('');
  };
  const submit = async () => {
    if (!form.titre.trim() || !form.contenu.trim()) { setStatus('erreur'); return; }
    setStatus('envoi');
    try {
      await onEnregistrer({ ...form, titre: form.titre.trim(), contenu: form.contenu.trim(), categorieId: form.categorieId || null, fichiers });
      localStorage.removeItem(key);
      setHasDraft(false);
      setFichiers([]);
      setStatus('repos');
    } catch { setStatus('erreur'); }
  };
  const lignes = form.contenu.split('\n');
  const taches = lignes.flatMap((ligne, index) => /^- \[([ xX])\] (.+)$/.test(ligne) ? [{ ligne, index }] : []);
  const basculerTache = (index: number) => {
    const copie = [...lignes];
    copie[index] = copie[index].replace(/^- \[([ xX])\]/, (_, etat: string) => `- [${etat.toLowerCase() === 'x' ? ' ' : 'x'}]`);
    update({ contenu: copie.join('\n') });
  };
  const statusText = status === 'local' ? 'Brouillon enregistré sur cet appareil' : status === 'erreur' ? 'Enregistrement impossible — réessayez' : status === 'envoi' ? 'Enregistrement…' : note ? 'Note enregistrée' : 'Nouvelle note';

  return <div className="editor-page">
    <header className="editor-topbar">
      <div className="editor-topbar-left"><button type="button" className="button button-secondary" onClick={onRetour}><IconArrowLeft size={18} />Retour</button><span role="status" className={`editor-status ${status === 'erreur' ? 'error' : ''}`}>{statusText}</span></div>
      <div className="editor-topbar-right"><div className="editor-mode-switch" role="group" aria-label="Mode d’édition">
        {(['écriture', 'aperçu', 'scindée'] as Mode[]).map((item) => <button key={item} type="button" aria-pressed={mode === item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>{item === 'écriture' ? 'Écriture' : item === 'aperçu' ? 'Aperçu' : 'Scindée'}</button>)}
      </div><button type="button" className="button button-primary editor-save-top" disabled={status === 'envoi'} onClick={() => void submit()}><IconDeviceFloppy size={18} />Enregistrer</button></div>
    </header>
    <div className="editor-inner">
      {hasDraft && <div className="surface editor-draft-banner"><span>Un brouillon local est disponible pour cette note.</span><button className="button button-secondary" onClick={recover}>Reprendre le brouillon</button></div>}
      {!note && <div className="editor-templates"><span className="muted">Commencer avec</span>{Object.entries(templates).map(([name, value]) => <button key={name} type="button" className="button button-secondary" onClick={() => update({ ...value })}><IconFileText size={15} />{name}</button>)}</div>}
      <div className="editor-layout">
        <section className="surface editor-paper">
          <div className="editor-mobile-modes editor-mode-switch" role="group" aria-label="Mode d’édition mobile"><button className={mode !== 'aperçu' ? 'active' : ''} onClick={() => setMode('écriture')}>Écriture</button><button className={mode === 'aperçu' ? 'active' : ''} onClick={() => setMode('aperçu')}>Aperçu</button></div>
          <div className="editor-toolbar" aria-label="Mise en forme">
            <button type="button" aria-label="Titre" onClick={() => insert('## ')}><IconH2 size={18} /></button>
            <button type="button" aria-label="Gras" onClick={() => insert('**', '**')}><IconBold size={18} /></button>
            <button type="button" aria-label="Insérer un lien" onClick={() => insert('[', '](https://)')}><IconLink size={18} /></button>
            <button type="button" aria-label="Liste" onClick={() => insert('- ')}><IconList size={18} /></button>
            <button type="button" onClick={() => insert('- [ ] ')}><IconCheck size={18} />Checklist</button>
          </div>
          <div className={`editor-workspace ${mode === 'scindée' ? 'split' : ''}`}>
            {mode !== 'aperçu' && <div className="editor-writing">
              <label className="editor-label" htmlFor="note-title">Titre de la note *</label>
              <input id="note-title" className="field" placeholder="Titre de la note" value={form.titre} onChange={(event) => update({ titre: event.target.value })} required />
              <label className="editor-label" htmlFor="note-content">Contenu *</label>
              <textarea id="note-content" ref={editorRef} className="field" rows={12} placeholder="Contenu" value={form.contenu} onChange={(event) => update({ contenu: event.target.value })} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') { event.preventDefault(); insert('**', '**'); } }} required />
            </div>}
            {mode !== 'écriture' && <div className="editor-preview" aria-label="Aperçu de la note"><h2>{form.titre || 'Sans titre'}</h2><div>{form.contenu.split('\n').map(contenuApercu)}</div></div>}
          </div>
          <div className="editor-word-count">{form.contenu.trim() ? form.contenu.trim().split(/\s+/).length : 0} mots</div>
          {taches.length > 0 && <div className="editor-tasks"><h3>Liste de tâches</h3>{taches.map(({ ligne, index }) => <label key={index}><input type="checkbox" checked={ligne.startsWith('- [x]') || ligne.startsWith('- [X]')} onChange={() => basculerTache(index)} /><span>{ligne.slice(6)}</span></label>)}</div>}
        </section>
        <aside className="surface editor-meta">
          <button className="editor-meta-heading" type="button" onClick={() => setShowOptions(!showOptions)} aria-expanded={showOptions}>Classement et pièces jointes <IconPlus size={18} /></button>
          <div className={`editor-meta-content ${showOptions ? 'open' : ''}`}>
            <div><label className="editor-label" htmlFor="note-category">Catégorie (facultative)</label><select id="note-category" className="field" value={form.categorieId} onChange={(event) => update({ categorieId: event.target.value })}><option value="">Sans catégorie</option>{categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.nom}</option>)}</select></div>
            <div><label className="editor-label" htmlFor="note-tag">Tags</label><div className="editor-tag-input"><input id="note-tag" className="field" placeholder="Ajouter un tag" value={tag} onChange={(event) => setTag(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTag(); } }} /><button className="button button-secondary" type="button" onClick={addTag}>Ajouter</button></div><div className="editor-tags">{form.tags.map((name) => <button type="button" key={name} onClick={() => update({ tags: form.tags.filter((t) => t !== name) })}>#{name} ×</button>)}</div></div>
            <div className="editor-files"><label className="editor-label" htmlFor="note-files">Pièces jointes (5 Mo max)</label><input id="note-files" type="file" multiple onChange={(event) => setFichiers(Array.from(event.target.files ?? []))} />{fichiers.map((file) => <p key={file.name}>{file.name} · prêt à envoyer</p>)}{note?.piecesJointes?.map((file) => <p key={file.id}>{file.nomOriginal} · envoyé</p>)}</div>
            <details className="editor-color"><summary>Couleur de la note</summary><div>{couleurs.map((color) => <button type="button" key={color} aria-label={`Couleur ${color}`} aria-pressed={form.couleur === color} onClick={() => update({ couleur: color })} style={{ backgroundColor: color }} />)}</div></details>
          </div>
        </aside>
      </div>
    </div>
    <div className="editor-mobile-footer"><button type="button" aria-label="Gras" className="icon-button" onClick={() => insert('**', '**')}><IconBold size={18} /></button><button type="button" aria-label="Liste" className="icon-button" onClick={() => insert('- ')}><IconList size={18} /></button><button type="button" className="button button-primary" disabled={status === 'envoi'} onClick={() => void submit()}>Enregistrer</button></div>
  </div>;
}
