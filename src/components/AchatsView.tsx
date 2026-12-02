import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, X } from 'lucide-react';
import { Achat, Fournisseur, Produit } from '../types/boutique';
import { formatDateFr, formatFCFA, formatNombre, todayISO } from '../utils/formatFr';

interface AchatsViewProps {
  achats: Achat[];
  produits: Produit[];
  fournisseurs: Fournisseur[];
  produitPreselectionneId: string | null;
  onEffacerPreselection: () => void;
  onAjouterAchat: (donnees: {
    fournisseurId: string;
    produitId: string;
    quantite: number;
    prixAchatUnitaire: number;
    statut: 'Reçu' | 'Commandé';
    dateISO: string;
    note?: string;
  }) => void;
  onMarquerRecu: (achatId: string) => void;
}

export function AchatsView({
  achats,
  produits,
  fournisseurs,
  produitPreselectionneId,
  onEffacerPreselection,
  onAjouterAchat,
  onMarquerRecu,
}: AchatsViewProps) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [fournisseurId, setFournisseurId] = useState(fournisseurs[0]?.id ?? '');
  const [produitId, setProduitId] = useState(produits[0]?.id ?? '');
  const [quantite, setQuantite] = useState('10');
  const [prixAchatUnitaire, setPrixAchatUnitaire] = useState('');
  const [statut, setStatut] = useState<'Reçu' | 'Commandé'>('Reçu');
  const [dateISO, setDateISO] = useState(todayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (produitPreselectionneId) {
      const prod = produits.find((p) => p.id === produitPreselectionneId);
      if (prod) {
        setProduitId(prod.id);
        setFournisseurId(prod.fournisseurId || fournisseurs[0]?.id || '');
        setPrixAchatUnitaire(String(prod.prixAchat));
        setQuantite(String(Math.max(5, prod.stockMinimum * 2)));
        setStatut('Reçu');
        setDateISO(todayISO());
        setNote('Réapprovisionnement suite à une alerte de stock');
        setModalOuvert(true);
      }
      onEffacerPreselection();
    }
  }, [produitPreselectionneId, produits, fournisseurs, onEffacerPreselection]);

  const ouvrirNouvelAchat = () => {
    const prod = produits[0];
    setProduitId(prod?.id ?? '');
    setFournisseurId(prod?.fournisseurId || fournisseurs[0]?.id || '');
    setPrixAchatUnitaire(prod ? String(prod.prixAchat) : '0');
    setQuantite('10');
    setStatut('Reçu');
    setDateISO(todayISO());
    setNote('');
    setModalOuvert(true);
  };

  const changerProduitSelectionne = (id: string) => {
    setProduitId(id);
    const prod = produits.find((p) => p.id === id);
    if (prod) {
      setPrixAchatUnitaire(String(prod.prixAchat));
      if (prod.fournisseurId) setFournisseurId(prod.fournisseurId);
    }
  };

  const totalAchatsRecus = useMemo(
    () => achats.filter((a) => a.statut === 'Reçu').reduce((s, a) => s + a.total, 0),
    [achats]
  );
  const totalAchatsEnAttente = useMemo(
    () => achats.filter((a) => a.statut === 'Commandé').reduce((s, a) => s + a.total, 0),
    [achats]
  );

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    const qte = Math.max(1, Math.round(Number(quantite)));
    const prix = Math.max(0, Math.round(Number(prixAchatUnitaire)));
    if (!produitId || !fournisseurId) return;

    onAjouterAchat({
      fournisseurId,
      produitId,
      quantite: qte,
      prixAchatUnitaire: prix,
      statut,
      dateISO,
      note: note.trim() || undefined,
    });
    setModalOuvert(false);
  };

  return (
    <div className="space-y-6">
      {/* Synthèse des achats */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-xs font-medium text-slate-500">Achats reçus en stock</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {formatFCFA(totalAchatsRecus)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Commandes en attente de livraison</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-amber-700">
              {formatFCFA(totalAchatsEnAttente)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={ouvrirNouvelAchat}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Enregistrer un achat</span>
        </button>
      </div>

      {/* Tableau des achats */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">N° Bon</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Fournisseur</th>
                <th className="px-4 py-3.5">Produit</th>
                <th className="px-4 py-3.5 text-right">Quantité</th>
                <th className="px-4 py-3.5 text-right">Prix d’achat unitaire</th>
                <th className="px-4 py-3.5 text-right">Montant total</th>
                <th className="px-6 py-3.5 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {achats.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucun achat fournisseur enregistré pour le moment.
                  </td>
                </tr>
              ) : (
                achats.map((achat) => (
                  <tr key={achat.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono-tabular font-medium text-slate-900">
                      {achat.numeroBon}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-600">
                      {formatDateFr(achat.dateISO)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-800">{achat.fournisseurNom}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{achat.produitNom}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                      {formatNombre(achat.quantite)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-600">
                      {formatFCFA(achat.prixAchatUnitaire)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                      {formatFCFA(achat.total)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {achat.statut === 'Reçu' ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Reçu en stock
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onMarquerRecu(achat.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Marquer reçu</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nouvel achat */}
      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Nouvel achat fournisseur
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
              {(produits.length === 0 || fournisseurs.length === 0) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  Pour enregistrer un achat, assurez-vous d’avoir d’abord créé au moins un produit et un fournisseur.
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700">Produit acheté</label>
                <select
                  value={produitId}
                  onChange={(e) => changerProduitSelectionne(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                >
                  {produits.length === 0 ? (
                    <option value="">Aucun produit enregistré</option>
                  ) : (
                    produits.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nom} (Stock : {formatNombre(p.stockActuel)})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Fournisseur</label>
                <select
                  value={fournisseurId}
                  onChange={(e) => setFournisseurId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                >
                  {fournisseurs.length === 0 ? (
                    <option value="">Aucun fournisseur enregistré</option>
                  ) : (
                    fournisseurs.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom} ({f.ville})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Quantité</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantite}
                    onChange={(e) => setQuantite(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Prix d’achat unitaire (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prixAchatUnitaire}
                    onChange={(e) => setPrixAchatUnitaire(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Date de l’achat
                  </label>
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
                    Statut de réception
                  </label>
                  <select
                    value={statut}
                    onChange={(e) => setStatut(e.target.value as 'Reçu' | 'Commandé')}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  >
                    <option value="Reçu">Reçu (ajouter immédiatement au stock)</option>
                    <option value="Commandé">Commandé (en attente de livraison)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Observation (facultatif)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Numéro de bordereau ou remarque..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="rounded-lg bg-slate-50 px-4 py-2.5 text-sm flex justify-between">
                <span className="text-slate-600">Montant total de l’achat</span>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {formatFCFA((Number(quantite) || 0) * (Number(prixAchatUnitaire) || 0))}
                </span>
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
                  Valider l’achat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
