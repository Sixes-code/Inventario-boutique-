import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Download, Wallet } from 'lucide-react';
import { Achat, Depense, Vente } from '../types/boutique';
import { downloadCSV, formatDateFr, formatFCFA, todayISO } from '../utils/formatFr';

interface TresorerieViewProps {
  ventes: Vente[];
  achats: Achat[];
  depenses: Depense[];
}

interface FluxTresorerie {
  id: string;
  dateISO: string;
  type: 'entree' | 'sortie';
  categorie: string;
  libelle: string;
  modePaiement: string;
  montant: number;
  soldeCumule: number;
}

export function TresorerieView({ ventes, achats, depenses }: TresorerieViewProps) {
  const [filtreType, setFiltreType] = useState<'tous' | 'entree' | 'sortie'>('tous');

  const { fluxChronologiques, totalEntrees, totalSorties, soldeNet, parMode } = useMemo(() => {
    const operationsBrutes: Omit<FluxTresorerie, 'soldeCumule'>[] = [];

    for (const v of ventes) {
      if (v.statut === 'Payée') {
        operationsBrutes.push({
          id: `v-${v.id}`,
          dateISO: v.dateISO,
          type: 'entree',
          categorie: 'Vente',
          libelle: `${v.numeroFacture} · ${v.clientNom}`,
          modePaiement: v.modePaiement,
          montant: v.total,
        });
      }
    }

    for (const a of achats) {
      if (a.statut === 'Reçu') {
        operationsBrutes.push({
          id: `a-${a.id}`,
          dateISO: a.dateISO,
          type: 'sortie',
          categorie: 'Achat fournisseur',
          libelle: `${a.numeroBon} · ${a.produitNom}`,
          modePaiement: 'Règlement fournisseur',
          montant: a.total,
        });
      }
    }

    for (const d of depenses) {
      operationsBrutes.push({
        id: `d-${d.id}`,
        dateISO: d.dateISO,
        type: 'sortie',
        categorie: `Dépense (${d.categorie})`,
        libelle: d.libelle,
        modePaiement: d.modePaiement,
        montant: d.montant,
      });
    }

    // Tri chronologique ascendant pour calculer le solde cumulé exact
    const triesAsc = [...operationsBrutes].sort((a, b) =>
      a.dateISO.localeCompare(b.dateISO)
    );

    let cumul = 0;
    const avecSolde: FluxTresorerie[] = triesAsc.map((op) => {
      cumul += op.type === 'entree' ? op.montant : -op.montant;
      return { ...op, soldeCumule: cumul };
    });

    const totalEnt = operationsBrutes
      .filter((o) => o.type === 'entree')
      .reduce((s, o) => s + o.montant, 0);
    const totalSort = operationsBrutes
      .filter((o) => o.type === 'sortie')
      .reduce((s, o) => s + o.montant, 0);

    const modes = new Map<string, number>();
    for (const v of ventes) {
      modes.set(v.modePaiement, (modes.get(v.modePaiement) ?? 0) + v.total);
    }

    return {
      fluxChronologiques: [...avecSolde].reverse(),
      totalEntrees: totalEnt,
      totalSorties: totalSort,
      soldeNet: totalEnt - totalSort,
      parMode: Array.from(modes.entries()),
    };
  }, [ventes, achats, depenses]);

  const fluxFiltres = useMemo(
    () =>
      fluxChronologiques.filter(
        (f) => filtreType === 'tous' || f.type === filtreType
      ),
    [fluxChronologiques, filtreType]
  );

  const exporterTresorerieCSV = () => {
    downloadCSV(
      `tresorerie-boutique-${todayISO()}.csv`,
      ['Date', 'Type', 'Catégorie', 'Libellé', 'Mode de paiement', 'Montant (FCFA)', 'Solde cumulé (FCFA)'],
      fluxFiltres.map((f) => [
        formatDateFr(f.dateISO),
        f.type === 'entree' ? 'Encaissement' : 'Décaissement',
        f.categorie,
        f.libelle,
        f.modePaiement,
        f.type === 'entree' ? f.montant : -f.montant,
        f.soldeCumule,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Indicateurs de trésorerie */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total des encaissements</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-800">
            +{formatFCFA(totalEntrees)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Recettes issues des ventes réglées</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total des décaissements</span>
            <ArrowUpRight className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-red-700">
            -{formatFCFA(totalSorties)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Achats de marchandises et dépenses</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Solde net de trésorerie</span>
            <Wallet className="h-4 w-4 text-slate-700" />
          </div>
          <p
            className={`mt-2 font-mono-tabular text-2xl font-bold ${
              soldeNet >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatFCFA(soldeNet)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Flux net disponible sur la période</p>
        </div>
      </div>

      {/* Répartition des encaissements par moyen de paiement */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-display text-sm font-semibold text-slate-900">
          Encaissements par mode de paiement
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {parMode.length === 0 ? (
            <p className="text-xs text-slate-500">Aucun encaissement enregistré.</p>
          ) : (
            parMode.map(([mode, total]) => (
              <div
                key={mode}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <span className="text-sm text-slate-700">{mode}</span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-900">
                  {formatFCFA(total)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Contrôles du journal */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/60 p-1">
          {[
            { id: 'tous', libelle: 'Tous les flux' },
            { id: 'entree', libelle: 'Encaissements uniquement' },
            { id: 'sortie', libelle: 'Décaissements uniquement' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltreType(tab.id as 'tous' | 'entree' | 'sortie')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filtreType === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.libelle}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exporterTresorerieCSV}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>Exporter le journal (CSV)</span>
        </button>
      </div>

      {/* Journal de trésorerie */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Date</th>
                <th className="px-4 py-3.5">Nature</th>
                <th className="px-4 py-3.5">Libellé de l’opération</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5 text-right">Flux</th>
                <th className="px-6 py-3.5 text-right">Solde cumulé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fluxFiltres.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucune opération de trésorerie enregistrée.
                  </td>
                </tr>
              ) : (
                fluxFiltres.map((flux) => (
                  <tr key={flux.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-600">
                      {formatDateFr(flux.dateISO)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">
                      <span
                        className={
                          flux.type === 'entree' ? 'text-emerald-700' : 'text-red-700'
                        }
                      >
                        {flux.categorie}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{flux.libelle}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{flux.modePaiement}</td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono-tabular font-semibold ${
                        flux.type === 'entree' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {flux.type === 'entree' ? '+' : '-'}
                      {formatFCFA(flux.montant)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono-tabular font-medium text-slate-900">
                      {formatFCFA(flux.soldeCumule)}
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
