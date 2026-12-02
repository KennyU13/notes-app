import { Icon } from '@tabler/icons-react';

export function StatsCard({ titre, valeur, Icone, className = '' }: { titre: string; valeur: number; Icone: Icon; className?: string }) {
  return <div className={`stats-card ${className}`}>
    <div className="stats-card-top"><span>{titre}</span><Icone size={19} stroke={1.8} aria-hidden="true" /></div>
    <p className="stats-card-number">{valeur}</p>
  </div>;
}
