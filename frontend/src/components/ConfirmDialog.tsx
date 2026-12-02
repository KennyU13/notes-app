import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';

export function ConfirmDialog({ ouvert, titre, description = 'Cette action est définitive.', confirmation = 'Confirmer', onConfirmer, onAnnuler }: { ouvert: boolean; titre: string; description?: string; confirmation?: string; onConfirmer: () => void; onAnnuler: () => void }) {
  const confirmationRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ouvert) return;
    const precedent = document.activeElement as HTMLElement | null;
    confirmationRef.current?.focus();
    const fermer = (event: KeyboardEvent) => { if (event.key === 'Escape') onAnnuler(); };
    document.addEventListener('keydown', fermer);
    return () => { document.removeEventListener('keydown', fermer); precedent?.focus(); };
  }, [ouvert]);
  if (!ouvert) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
      <motion.div role="dialog" aria-modal="true" aria-labelledby="confirmation-title" initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm rounded-3xl bg-glass p-6 shadow-glass">
        <h2 id="confirmation-title" className="text-xl font-semibold">{titre}</h2>
        <p className="mt-2 text-white/70">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onAnnuler} className="rounded-2xl border border-white/20 px-4 py-2">Annuler</button>
          <button ref={confirmationRef} onClick={onConfirmer} className="button button-primary">{confirmation}</button>
        </div>
      </motion.div>
    </div>
  );
}
