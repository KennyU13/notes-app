export function resumeNote(contenu: string) {
  return contenu
    .split(/\r?\n/)
    .map((ligne) => ligne.trim())
    .filter((ligne) => ligne && !/^\|?\s*:?-{3,}/.test(ligne))
    .map((ligne) => ligne
      .replace(/^#{1,6}\s+/, '')
      .replace(/^[-*]\s+\[[ xX]\]\s+/, '')
      .replace(/^[-*]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/\*\*|__|`/g, '')
      .replace(/\s*\|\s*/g, ' · '))
    .join(' · ');
}

export function progressionTaches(contenu: string) {
  const taches = [...contenu.matchAll(/^\s*[-*]\s+\[([ xX])\]/gm)];
  return { terminees: taches.filter((tache) => tache[1].toLowerCase() === 'x').length, total: taches.length };
}
