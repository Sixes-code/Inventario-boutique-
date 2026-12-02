import { FormEvent, useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { CategorieDepense, Depense, ModePaiement } from '../types/boutique';
import {
  downloadCSV,
  formatDateFr,
  formatFCFA,
  isSameMonth,
  todayISO,
} from '../utils/formatFr';
import { ConfirmModal } from './ConfirmModal';

interface DepensesViewProps {
  depenses: Depense[];
  onAjouterDepense: (depense: Omit<Depense, 'id'>) => void;
  onSupprimerDepense: (id: string) => void;
}

const CATEGORIES_DEPENSE: CategorieDepense[] = [
  'Loyer',
  'Électricité et eau',
  'Salaires',
  'Transport',
  'Marketing',
  'Fournitures',
  'Autres',
];

export function DepensesView({
  depenses,
  onAjouterDepense,
  onSupprimerDepense,
}: DepensesViewProps) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [filtreCategorie, setFiltreCategorie] = useState<string>('Toutes');
  const [depenseASupprimer, setDepenseASupprimer] = useState<Depense | null>(null);

  const [libelle, setLibelle] = useState('');
  const [categorie, setCategorie] = useState<CategorieDepense>('Fournitures');
  const [montant, setMontant] = useState('');
  const [modePaiement, setModePaiement] = useState<ModePaiement>('Espèces');
  const [dateISO, setDateISO] = useState(todayISO());
  const [note, setNote] = useState('');

  const aujourdHui = todayISO();

  const totaux = useMemo(() => {
    const totalMois = depenses
      .filter((d) => isSameMonth(d.dateISO, aujourdHui))
      .reduce((s, d) => s + d.montant, 0);
    const totalGlobal = depenses.reduce((s, d) => s + d.montant, 0);
    return { totalMois, totalGlobal };
  }, [depenses, aujourdHui]);

  const depensesFiltrees = useMemo(() => {
    return [...depenses]
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
      .filter((d) => filtreCategorie === 'Toutes' || d.categorie === filtreCategorie);
  }, [depenses, filtreCategorie]);

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    const montantNum = Math.round(Number(montant));
    if (!libelle.trim() || !Number.isFinite(montantNum) || montantNum <= 0) return;
    onAjouterDepense({
      libelle: libelle.trim(),
      categorie,
      montant: montantNum,
      modePaiement,
      dateISO,
      note: note.trim() || undefined,
    });
    setLibelle('');
    setMontant('');
    setNote('');
    setModalOuvert(false);
  };

  const exporterCSV = () => {
    downloadCSV(
      `depenses-boutique-${todayISO()}.csv`,
      ['Date', 'Libellé', 'Catégorie', 'Mode de paiement', 'Montant (FCFA)'],
      depensesFiltrees.map((d) => [
        formatDateFr(d.dateISO),
        d.libelle,
        d.categorie,
        d.modePaiement,
        d.montant,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête des dépenses */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-xs font-medium text-slate-500">Dépenses du mois en cours</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {formatFCFA(totaux.totalMois)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total cumulé des dépenses</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-700">
              {formatFCFA(totaux.totalGlobal)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exporterCSV}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Exporter (CSV)
          </button>
          <button
            type="button"
            onClick={() => setModalOuvert(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Nouvelle dépense</span>
          </button>
        </div>
      </div>

      {/* Filtre par catégorie */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/60 p-1 w-fit">
        {['Toutes', ...CATEGORIES_DEPENSE].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFiltreCategorie(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filtreCategorie === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tableau des dépenses */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Date</th>
                <th className="px-4 py-3.5">Libellé de la dépense</th>
                <th className="px-4 py-3.5">Catégorie</th>
                <th className="px-4 py-3.5">Paiement</th>
                <th className="px-4 py-3.5 text-right">Montant</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {depensesFiltrees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucune dépense enregistrée dans cette catégorie.
                  </td>
                </tr>
              ) : (
                depensesFiltrees.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-600">
                      {formatDateFr(dep.dateISO)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{dep.libelle}</p>
                      {dep.note && <p className="text-xs text-slate-500">{dep.note}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{dep.categorie}</td>
                    <td className="px-4 py-3.5 text-slate-600">{dep.modePaiement}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-red-700">
                      -{formatFCFA(dep.montant)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDepenseASupprimer(dep)}
                        aria-label={`Supprimer ${dep.libelle}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nouvelle dépense */}
      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Enregistrer une dépense
              </h3>
              <button
                type="button"
                onClick={() => setModalOuvert(false)}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={soumettre} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Libellé de la dépense
                </label>
                <input
                  type="text"
                  required
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  placeholder="Ex. : Facture eau, salaire vendeur..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Catégorie</label>
                  <select
                    value={categorie}
                    onChange={(e) => setCategorie(e.target.value as CategorieDepense)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  >
                    {CATEGORIES_DEPENSE.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Montant (FCFA)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    placeholder="Ex. : 15 000"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Mode de paiement
                  </label>
                  <select
                    value={modePaiement}
                    onChange={(e) => setModePaiement(e.target.value as ModePaiement)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  >
                    <option value="Espèces">Espèces</option>
                    <option value="Mobile Money">Mobile Money</option>
                    <option value="Carte bancaire">Carte bancaire</option>
                    <option value="Virement">Virement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Remarque (facultatif)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOuvert(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Enregistrer la dépense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        ouvert={Boolean(depenseASupprimer)}
        titre="Supprimer la dépense"
        message={
          depenseASupprimer
            ? `Confirmez-vous la suppression de la dépense « ${depenseASupprimer.libelle} » (${formatFCFA(
                depenseASupprimer.montant
              )}) ?`
            : ''
        }
        libelleConfirmer="Supprimer"
        danger
        onAnnuler={() => setDepenseASupprimer(null)}
        onConfirmer={() => {
          if (depenseASupprimer) {
            onSupprimerDepense(depenseASupprimer.id);
            setDepenseASupprimer(null);
          }
        }}
      />
    </div>
  );
}
