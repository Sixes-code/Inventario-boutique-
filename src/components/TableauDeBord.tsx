import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Package,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Depense,
  OngletNavigation,
  Produit,
  Vente,
} from '../types/boutique';
import {
  daysAgoISO,
  formatDateFr,
  formatFCFA,
  formatNombre,
  formatPourcent,
  isSameDay,
  isSameMonth,
  todayISO,
} from '../utils/formatFr';

interface TableauDeBordProps {
  produits: Produit[];
  ventes: Vente[];
  depenses: Depense[];
  onNaviguer: (onglet: OngletNavigation) => void;
  onVoirFacture: (vente: Vente) => void;
  onReapprovisionner: (produitId: string) => void;
}

export function TableauDeBord({
  produits,
  ventes,
  depenses,
  onNaviguer,
  onVoirFacture,
  onReapprovisionner,
}: TableauDeBordProps) {
  const [jourSurvole, setJourSurvole] = useState<string | null>(null);
  const aujourdHui = todayISO();

  const stats = useMemo(() => {
    const ventesJour = ventes.filter((v) => isSameDay(v.dateISO, aujourdHui));
    const depensesJour = depenses.filter((d) => isSameDay(d.dateISO, aujourdHui));
    const ventesMois = ventes.filter((v) => isSameMonth(v.dateISO, aujourdHui));
    const depensesMois = depenses.filter((d) => isSameMonth(d.dateISO, aujourdHui));

    const caJour = ventesJour.reduce((s, v) => s + v.total, 0);
    const beneficeBrutJour = ventesJour.reduce((s, v) => s + v.beneficeBrut, 0);
    const totalDepensesJour = depensesJour.reduce((s, d) => s + d.montant, 0);
    const beneficeNetJour = beneficeBrutJour - totalDepensesJour;

    const caMois = ventesMois.reduce((s, v) => s + v.total, 0);
    const beneficeBrutMois = ventesMois.reduce((s, v) => s + v.beneficeBrut, 0);
    const totalDepensesMois = depensesMois.reduce((s, d) => s + d.montant, 0);
    const beneficeNetMois = beneficeBrutMois - totalDepensesMois;
    const margeMois = caMois > 0 ? (beneficeBrutMois / caMois) * 100 : 0;

    const valeurStockAchat = produits.reduce(
      (s, p) => s + p.prixAchat * p.stockActuel,
      0
    );
    const valeurStockVente = produits.reduce(
      (s, p) => s + p.prixVente * p.stockActuel,
      0
    );
    const produitsEnAlerte = produits.filter(
      (p) => p.stockActuel <= p.stockMinimum
    );

    return {
      caJour,
      beneficeBrutJour,
      beneficeNetJour,
      caMois,
      beneficeBrutMois,
      totalDepensesMois,
      beneficeNetMois,
      margeMois,
      valeurStockAchat,
      valeurStockVente,
      produitsEnAlerte,
      nombreVentesMois: ventesMois.length,
    };
  }, [produits, ventes, depenses, aujourdHui]);

  const serie7Jours = useMemo(() => {
    const jours: {
      dateISO: string;
      libelleCourt: string;
      ca: number;
      benefice: number;
      depenses: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const iso = daysAgoISO(i);
      const ca = ventes
        .filter((v) => isSameDay(v.dateISO, iso))
        .reduce((s, v) => s + v.total, 0);
      const benefice = ventes
        .filter((v) => isSameDay(v.dateISO, iso))
        .reduce((s, v) => s + v.beneficeBrut, 0);
      const dep = depenses
        .filter((d) => isSameDay(d.dateISO, iso))
        .reduce((s, d) => s + d.montant, 0);

      jours.push({
        dateISO: iso,
        libelleCourt: formatDateFr(iso).slice(0, 5),
        ca,
        benefice,
        depenses: dep,
      });
    }
    return jours;
  }, [ventes, depenses]);

  const maxChartValue = useMemo(() => {
    const maxVal = Math.max(
      ...serie7Jours.map((j) => Math.max(j.ca, j.benefice, j.depenses)),
      10000
    );
    return Math.ceil(maxVal / 10000) * 10000;
  }, [serie7Jours]);

  const jourActif =
    serie7Jours.find((j) => j.dateISO === jourSurvole) ||
    serie7Jours[serie7Jours.length - 1];

  const dernieresVentes = useMemo(
    () =>
      [...ventes]
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO) || b.numeroFacture.localeCompare(a.numeroFacture))
        .slice(0, 5),
    [ventes]
  );

  return (
    <div className="space-y-6">
      {/* Bandeau de synthèse quotidienne et mensuelle en français */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Synthèse de votre activité · {formatDateFr(aujourdHui)}
          </h2>
          <p className="text-sm text-slate-600">
            Votre bénéfice du jour est de{' '}
            <span className="font-mono-tabular font-semibold text-emerald-700">
              {formatFCFA(stats.beneficeBrutJour)}
            </span>
            . Votre chiffre d’affaires du mois est de{' '}
            <span className="font-mono-tabular font-semibold text-slate-900">
              {formatFCFA(stats.caMois)}
            </span>
            .
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNaviguer('ventes')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
          >
            <span>Enregistrer une vente</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNaviguer('rapports')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <span>Consulter les rapports</span>
          </button>
        </div>
      </div>

      {/* Grille des 4 indicateurs clés */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Chiffre d’affaires (mois)</span>
            <TrendingUp className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatFCFA(stats.caMois)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Aujourd’hui : <span className="font-mono-tabular font-medium text-slate-700">{formatFCFA(stats.caJour)}</span> · {formatNombre(stats.nombreVentesMois)} ventes
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Bénéfice brut (mois)</span>
            <Receipt className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-800">
            {formatFCFA(stats.beneficeBrutMois)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Marge bénéficiaire : <span className="font-mono-tabular font-medium text-slate-700">{formatPourcent(stats.margeMois)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Bénéfice net (mois)</span>
            <Wallet className="h-4 w-4 text-slate-600" />
          </div>
          <p
            className={`mt-2 font-mono-tabular text-2xl font-bold ${
              stats.beneficeNetMois >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatFCFA(stats.beneficeNetMois)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Dépenses du mois : <span className="font-mono-tabular font-medium text-slate-700">{formatFCFA(stats.totalDepensesMois)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Valeur du stock (achat)</span>
            <Package className="h-4 w-4 text-slate-600" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatFCFA(stats.valeurStockAchat)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Potentiel vente : <span className="font-mono-tabular font-medium text-slate-700">{formatFCFA(stats.valeurStockVente)}</span>
          </p>
        </div>
      </div>

      {/* Graphique sur 7 jours + Alertes de stock */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Évolution des 7 derniers jours
              </h3>
              <p className="text-xs text-slate-500">
                Comparatif quotidien du chiffre d’affaires et du bénéfice brut en FCFA
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-800" />
                Chiffre d’affaires
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                Bénéfice brut
              </span>
            </div>
          </div>

          {/* Détail du jour sélectionné / survolé */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-xs">
            <span className="font-medium text-slate-700">
              Journée du <span className="font-mono-tabular">{formatDateFr(jourActif.dateISO)}</span>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-slate-600">
                Chiffre d’affaires :{' '}
                <strong className="font-mono-tabular text-slate-900">
                  {formatFCFA(jourActif.ca)}
                </strong>
              </span>
              <span className="text-slate-600">
                Bénéfice brut :{' '}
                <strong className="font-mono-tabular text-emerald-700">
                  {formatFCFA(jourActif.benefice)}
                </strong>
              </span>
              <span className="text-slate-600">
                Dépenses :{' '}
                <strong className="font-mono-tabular text-amber-700">
                  {formatFCFA(jourActif.depenses)}
                </strong>
              </span>
            </div>
          </div>

          {/* Graphique en barres SVG propre et accessible */}
          <div className="mt-5">
            {ventes.length === 0 && depenses.length === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-6 text-center">
                <p className="font-mono-tabular text-lg font-semibold text-slate-800">
                  0 FCFA
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Aucune vente ni dépense enregistrée sur les 7 derniers jours.
                </p>
              </div>
            ) : (
              <svg
                viewBox="0 0 640 220"
                className="h-56 w-full overflow-visible"
                role="img"
                aria-label="Graphique du chiffre d'affaires et du bénéfice des 7 derniers jours"
              >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 180 - ratio * 150;
                const valeur = Math.round(maxChartValue * ratio);
                return (
                  <g key={idx}>
                    <line
                      x1="64"
                      y1={y}
                      x2="624"
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="56"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px]"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formatNombre(valeur)}
                    </text>
                  </g>
                );
              })}

              {serie7Jours.map((jour, index) => {
                const groupeX = 82 + index * 78;
                const hauteurCA = Math.max(2, (jour.ca / maxChartValue) * 150);
                const hauteurBenef = Math.max(2, (jour.benefice / maxChartValue) * 150);
                const estSurvole = jourActif.dateISO === jour.dateISO;

                return (
                  <g
                    key={jour.dateISO}
                    className="cursor-pointer"
                    onMouseEnter={() => setJourSurvole(jour.dateISO)}
                    onClick={() => setJourSurvole(jour.dateISO)}
                  >
                    <rect
                      x={groupeX - 8}
                      y="20"
                      width="62"
                      height="170"
                      rx="6"
                      fill={estSurvole ? '#F1F5F9' : 'transparent'}
                    />
                    <rect
                      x={groupeX}
                      y={180 - (jour.ca > 0 ? hauteurCA : 0)}
                      width="20"
                      height={jour.ca > 0 ? hauteurCA : 0}
                      rx="3"
                      fill="#1E293B"
                    />
                    <rect
                      x={groupeX + 24}
                      y={180 - (jour.benefice > 0 ? hauteurBenef : 0)}
                      width="20"
                      height={jour.benefice > 0 ? hauteurBenef : 0}
                      rx="3"
                      fill="#047857"
                    />
                    <text
                      x={groupeX + 22}
                      y="202"
                      textAnchor="middle"
                      className={`text-[11px] ${
                        estSurvole ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {jour.libelleCourt}
                    </text>
                  </g>
                );
              })}
              </svg>
            )}
          </div>
        </div>

        {/* Alertes de stock */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Alertes de stock
              </h3>
              <p className="text-xs text-slate-500">
                {stats.produitsEnAlerte.length > 0
                  ? `${formatNombre(stats.produitsEnAlerte.length)} article(s) à réapprovisionner`
                  : 'Tous les niveaux de stock sont normaux'}
              </p>
            </div>
            <AlertTriangle
              className={`h-5 w-5 ${
                stats.produitsEnAlerte.length > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            />
          </div>

          <div className="mt-4 flex-1 divide-y divide-slate-100">
            {produits.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  Aucun produit enregistré dans votre inventaire pour le moment.
                </p>
                <button
                  type="button"
                  onClick={() => onNaviguer('produits')}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-slate-50"
                >
                  Ajouter votre premier produit
                </button>
              </div>
            ) : stats.produitsEnAlerte.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Aucune alerte en cours. Votre inventaire est bien approvisionné.
              </p>
            ) : (
              stats.produitsEnAlerte.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{prod.nom}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {prod.stockActuel === 0 ? (
                        <span className="font-semibold text-red-700">Rupture de stock</span>
                      ) : (
                        <span className="font-medium text-amber-700">
                          Attention : votre stock est bientôt épuisé
                        </span>
                      )}{' '}
                      · Reste{' '}
                      <span className="font-mono-tabular font-semibold text-slate-800">
                        {formatNombre(prod.stockActuel)}
                      </span>{' '}
                      (seuil {formatNombre(prod.stockMinimum)})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReapprovisionner(prod.id)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    Commander
                  </button>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNaviguer('inventaire')}
            className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Voir tout l’inventaire
          </button>
        </div>
      </div>

      {/* Dernières ventes */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Dernières ventes enregistrées
            </h3>
            <p className="text-xs text-slate-500">
              Accédez aux factures et au bénéfice généré par chaque opération
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNaviguer('ventes')}
            className="text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800 whitespace-nowrap"
          >
            Tout afficher
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">N° Facture</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Paiement</th>
                <th className="px-4 py-3 text-right">Montant total</th>
                <th className="px-4 py-3 text-right">Bénéfice brut</th>
                <th className="px-6 py-3 text-right">Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dernieresVentes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucune vente enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                dernieresVentes.map((vente) => (
                  <tr key={vente.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono-tabular font-medium text-slate-900">
                      {vente.numeroFacture}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-600">
                      {formatDateFr(vente.dateISO)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-800">{vente.clientNom}</td>
                    <td className="px-4 py-3.5 text-slate-600">{vente.modePaiement}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                      {formatFCFA(vente.total)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-medium text-emerald-700">
                      {formatFCFA(vente.beneficeBrut)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onVoirFacture(vente)}
                        className="text-xs font-medium text-emerald-700 hover:underline whitespace-nowrap"
                      >
                        Voir le reçu
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
