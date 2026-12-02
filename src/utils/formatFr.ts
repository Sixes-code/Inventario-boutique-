/**
 * Utilitaires de formatage strictement conformes aux conventions françaises :
 * - Montants en FCFA (ex. : 125 000 FCFA)
 * - Dates au format JJ/MM/AAAA
 * - Nombres avec séparateur des milliers par espace et virgule décimale
 */

export function formatNombre(valeur: number, decimales = 0): string {
  const arrondi = Number.isFinite(valeur) ? valeur : 0;
  const formate = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(arrondi);
  // Remplacer les espaces insécables étroits par des espaces standards lisibles
  return formate.replace(/\u202f|\u00a0/g, ' ');
}

export function formatFCFA(montant: number): string {
  const arrondi = Math.round(Number.isFinite(montant) ? montant : 0);
  return `${formatNombre(arrondi, 0)} FCFA`;
}

export function formatPourcent(valeur: number): string {
  const arrondi = Number.isFinite(valeur) ? valeur : 0;
  return `${formatNombre(arrondi, 1)} %`;
}

export function todayISO(): string {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

export function daysAgoISO(jours: number): string {
  const date = new Date();
  date.setDate(date.getDate() - jours);
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

export function formatDateFr(dateISO: string): string {
  if (!dateISO) return '—';
  const partieDate = dateISO.slice(0, 10);
  const segments = partieDate.split('-');
  if (segments.length !== 3) return dateISO;
  const [annee, mois, jour] = segments;
  return `${jour.padStart(2, '0')}/${mois.padStart(2, '0')}/${annee}`;
}

export function formatMoisAnneeFr(dateISO: string): string {
  const moisNoms = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ];
  const segments = dateISO.slice(0, 10).split('-');
  if (segments.length !== 3) return dateISO;
  const annee = segments[0];
  const indexMois = Math.max(0, Math.min(11, parseInt(segments[1], 10) - 1));
  return `${moisNoms[indexMois]} ${annee}`;
}

export function isSameDay(dateA: string, dateB: string): boolean {
  return dateA.slice(0, 10) === dateB.slice(0, 10);
}

export function isSameMonth(dateA: string, dateB: string): boolean {
  return dateA.slice(0, 7) === dateB.slice(0, 7);
}

export function generateId(prefixe: string): string {
  return `${prefixe}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function downloadCSV(
  nomFichier: string,
  entetes: string[],
  lignes: (string | number)[][]
): void {
  const echapper = (cellule: string | number): string => {
    const texte = String(cellule ?? '');
    if (texte.includes(';') || texte.includes('"') || texte.includes('\n')) {
      return `"${texte.replace(/"/g, '""')}"`;
    }
    return texte;
  };
  const contenu = [
    entetes.map(echapper).join(';'),
    ...lignes.map((ligne) => ligne.map(echapper).join(';')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + contenu], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  URL.revokeObjectURL(url);
}
