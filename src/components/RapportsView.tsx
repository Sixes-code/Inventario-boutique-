import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Achat, Depense, ParametresBoutique, Produit, Vente } from '../types/boutique';
import {
  downloadCSV,
  formatDateFr,
  formatFCFA,
  formatMoisAnneeFr,
  formatNombre,
  formatPourcent,
  isSameDay,
  isSameMonth,
  todayISO,
} from '../utils/formatFr';

interface RapportsViewProps {
  ventes: Vente[];
  achats: Achat[];
  depenses: Depense[];
  produits: Produit[];
  parametres: ParametresBoutique;
}

type PeriodeRapport = 'jour' | 'mois' | 'global';

export function RapportsView({
  ventes,
  achats,
  depenses,
  produits,
  parametres,
}: RapportsViewProps) {
  const [periode, setPeriode] = useState<PeriodeRapport>('mois');
  const aujourdHui = todayISO();

  const libellePeriode =
    periode === 'jour'
      ? `Journée du ${formatDateFr(aujourdHui)}`
      : periode === 'mois'
      ? `Mois de ${formatMoisAnneeFr(aujourdHui)}`
      : 'Ensemble de l’exercice';

  const donnees = useMemo(() => {
    const filtrerDate = (iso: string) => {
      if (periode === 'jour') return isSameDay(iso, aujourdHui);
      if (periode === 'mois') return isSameMonth(iso, aujourdHui);
      return true;
    };

    const ventesPeriode = ventes.filter((v) => filtrerDate(v.dateISO));
    const achatsPeriode = achats.filter((a) => filtrerDate(a.dateISO) && a.statut === 'Reçu');
    const depensesPeriode = depenses.filter((d) => filtrerDate(d.dateISO));

    const chiffreAffaires = ventesPeriode.reduce((s, v) => s + v.total, 0);
    const coutMarchandises = ventesPeriode.reduce((s, v) => s + v.coutTotal, 0);
    const beneficeBrut = ventesPeriode.reduce((s, v) => s + v.beneficeBrut, 0);
    const totalDepenses = depensesPeriode.reduce((s, d) => s + d.montant, 0);
    const beneficeNet = beneficeBrut - totalDepenses;
    const totalAchats = achatsPeriode.reduce((s, a) => s + a.total, 0);

    const margeBrutePct = chiffreAffaires > 0 ? (beneficeBrut / chiffreAffaires) * 100 : 0;
    const margeNettePct = chiffreAffaires > 0 ? (beneficeNet / chiffreAffaires) * 100 : 0;

    // Performance par produit
    const mapProduits = new Map<
      string,
      { nom: string; reference: string; quantite: number; ca: number; benefice: number }
    >();

    for (const v of ventesPeriode) {
      for (const l of v.lignes) {
        const courant = mapProduits.get(l.produitId) ?? {
          nom: l.nom,
          reference: l.reference,
          quantite: 0,
          ca: 0,
          benefice: 0,
        };
        courant.quantite += l.quantite;
        courant.ca += l.sousTotal;
        courant.benefice += (l.prixUnitaire - l.prixAchatUnitaire) * l.quantite;
        mapProduits.set(l.produitId, courant);
      }
    }

    const topProduits = Array.from(mapProduits.values()).sort((a, b) => b.ca - a.ca);

    // Dépenses par catégorie
    const mapDepenses = new Map<string, number>();
    for (const d of depensesPeriode) {
      mapDepenses.set(d.categorie, (mapDepenses.get(d.categorie) ?? 0) + d.montant);
    }
    const repartitionDepenses = Array.from(mapDepenses.entries()).sort((a, b) => b[1] - a[1]);

    const valeurStockActuel = produits.reduce((s, p) => s + p.prixAchat * p.stockActuel, 0);

    return {
      nbVentes: ventesPeriode.length,
      chiffreAffaires,
      coutMarchandises,
      beneficeBrut,
      totalDepenses,
      beneficeNet,
      totalAchats,
      margeBrutePct,
      margeNettePct,
      topProduits,
      repartitionDepenses,
      valeurStockActuel,
    };
  }, [ventes, achats, depenses, produits, periode, aujourdHui]);

  const exporterRapportCSV = () => {
    downloadCSV(
      `rapport-financier-${periode}-${todayISO()}.csv`,
      ['Indicateur financier', 'Période', 'Valeur'],
      [
        ['Boutique', libellePeriode, parametres.nomBoutique],
        ['Nombre de ventes', libellePeriode, donnees.nbVentes],
        ['Chiffre d’affaires (FCFA)', libellePeriode, donnees.chiffreAffaires],
        ['Coût des marchandises vendues (FCFA)', libellePeriode, donnees.coutMarchandises],
        ['Bénéfice brut (FCFA)', libellePeriode, donnees.beneficeBrut],
        ['Marge bénéficiaire brute (%)', libellePeriode, formatPourcent(donnees.margeBrutePct)],
        ['Total des dépenses (FCFA)', libellePeriode, donnees.totalDepenses],
        ['Bénéfice net (FCFA)', libellePeriode, donnees.beneficeNet],
        ['Marge bénéficiaire nette (%)', libellePeriode, formatPourcent(donnees.margeNettePct)],
        ['Achats de réapprovisionnement (FCFA)', libellePeriode, donnees.totalAchats],
        ['Valeur actuelle du stock au prix d’achat (FCFA)', libellePeriode, donnees.valeurStockActuel],
      ]
    );
  };

  return (
    <div className="space-y-6">
      {/* Barre de période et export */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'jour', libelle: 'Aujourd’hui' },
            { id: 'mois', libelle: 'Ce mois-ci' },
            { id: 'global', libelle: 'Toute la période' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriode(tab.id as PeriodeRapport)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                periode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.libelle}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exporterRapportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Exporter le rapport (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimer le rapport</span>
          </button>
        </div>
      </div>

      {/* En-tête imprimable du rapport */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-slate-500">Rapport financier officiel</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              {parametres.nomBoutique} · {libellePeriode}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Édité le {formatDateFr(aujourdHui)} · Devise : Francs CFA (FCFA)
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Résultat net de la période</p>
            <p
              className={`font-mono-tabular text-2xl font-bold ${
                donnees.beneficeNet >= 0 ? 'text-emerald-800' : 'text-red-700'
              }`}
            >
              {formatFCFA(donnees.beneficeNet)}
            </p>
          </div>
        </div>

        {/* Compte de résultat simplifié */}
        <div className="mt-6">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Compte de résultat simplifié
          </h3>
          <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-700">
                Chiffre d’affaires ({formatNombre(donnees.nbVentes)} ventes)
              </span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {formatFCFA(donnees.chiffreAffaires)}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-600">Coût d’achat des marchandises vendues</span>
              <span className="font-mono-tabular text-slate-700">
                -{formatFCFA(donnees.coutMarchandises)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-50/70 px-4 py-3 text-sm font-semibold">
              <span className="text-slate-900">
                Bénéfice brut (Marge bénéficiaire : {formatPourcent(donnees.margeBrutePct)})
              </span>
              <span className="font-mono-tabular text-emerald-700">
                {formatFCFA(donnees.beneficeBrut)}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-600">Dépenses d’exploitation</span>
              <span className="font-mono-tabular text-red-700">
                -{formatFCFA(donnees.totalDepenses)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-emerald-50/50 px-4 py-3.5 text-base font-bold">
              <span className="text-slate-900">
                Bénéfice net (Marge nette : {formatPourcent(donnees.margeNettePct)})
              </span>
              <span
                className={`font-mono-tabular ${
                  donnees.beneficeNet >= 0 ? 'text-emerald-800' : 'text-red-700'
                }`}
              >
                {formatFCFA(donnees.beneficeNet)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tableaux détaillés : Top produits et Dépenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Ventes et bénéfices par produit
            </h3>
            <p className="text-xs text-slate-500">{libellePeriode}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3">Produit</th>
                  <th className="px-3 py-3 text-right">Qté</th>
                  <th className="px-3 py-3 text-right">Chiffre d’affaires</th>
                  <th className="px-6 py-3 text-right">Bénéfice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donnees.topProduits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-500">
                      Aucune vente sur cette période.
                    </td>
                  </tr>
                ) : (
                  donnees.topProduits.map((p) => (
                    <tr key={p.reference}>
                      <td className="px-6 py-3">
                        <p className="font-medium text-slate-900">{p.nom}</p>
                        <p className="text-xs font-mono-tabular text-slate-500">{p.reference}</p>
                      </td>
                      <td className="px-3 py-3 text-right font-mono-tabular text-slate-700">
                        {formatNombre(p.quantite)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-tabular font-medium text-slate-900">
                        {formatFCFA(p.ca)}
                      </td>
                      <td className="px-6 py-3 text-right font-mono-tabular font-semibold text-emerald-700">
                        {formatFCFA(p.benefice)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Répartition des dépenses
            </h3>
            <p className="text-xs text-slate-500">{libellePeriode}</p>
          </div>
          <div className="p-6 space-y-4">
            {donnees.repartitionDepenses.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Aucune dépense enregistrée sur cette période.
              </p>
            ) : (
              donnees.repartitionDepenses.map(([cat, montant]) => {
                const part =
                  donnees.totalDepenses > 0 ? (montant / donnees.totalDepenses) * 100 : 0;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-slate-800">{cat}</span>
                      <span className="font-mono-tabular text-slate-900">
                        {formatFCFA(montant)} ({formatPourcent(part)})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-800"
                        style={{ width: `${Math.min(100, Math.round(part))}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
