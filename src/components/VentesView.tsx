import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  Client,
  LigneVente,
  ModePaiement,
  Produit,
  Vente,
} from '../types/boutique';
import {
  downloadCSV,
  formatDateFr,
  formatFCFA,
  formatNombre,
  todayISO,
} from '../utils/formatFr';

interface VentesViewProps {
  produits: Produit[];
  clients: Client[];
  ventes: Vente[];
  onEnregistrerVente: (donnees: {
    clientId: string;
    clientNom: string;
    lignes: LigneVente[];
    remise: number;
    modePaiement: ModePaiement;
    note?: string;
  }) => Vente | null;
  onVoirFacture: (vente: Vente) => void;
  onNotif: (type: 'succes' | 'erreur' | 'avertissement' | 'info', texte: string) => void;
}

export function VentesView({
  produits,
  clients,
  ventes,
  onEnregistrerVente,
  onVoirFacture,
  onNotif,
}: VentesViewProps) {
  const [sousOnglet, setSousOnglet] = useState<'caisse' | 'historique'>('caisse');
  const [rechercheProduit, setRechercheProduit] = useState('');
  const [rechercheFacture, setRechercheFacture] = useState('');

  const [panier, setPanier] = useState<LigneVente[]>([]);
  const [clientId, setClientId] = useState<string>('cli-passage');
  const [remise, setRemise] = useState<string>('0');
  const [modePaiement, setModePaiement] = useState<ModePaiement>('Espèces');
  const [note, setNote] = useState('');

  const produitsFiltres = useMemo(() => {
    const q = rechercheProduit.trim().toLowerCase();
    return produits.filter(
      (p) =>
        !q ||
        p.nom.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        p.categorie.toLowerCase().includes(q)
    );
  }, [produits, rechercheProduit]);

  const ventesFiltrees = useMemo(() => {
    const q = rechercheFacture.trim().toLowerCase();
    return [...ventes]
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO) || b.numeroFacture.localeCompare(a.numeroFacture))
      .filter(
        (v) =>
          !q ||
          v.numeroFacture.toLowerCase().includes(q) ||
          v.clientNom.toLowerCase().includes(q) ||
          v.modePaiement.toLowerCase().includes(q)
      );
  }, [ventes, rechercheFacture]);

  const ajouterAuPanier = (produit: Produit) => {
    if (produit.stockActuel <= 0) {
      onNotif('erreur', 'Stock insuffisant pour ce produit.');
      return;
    }

    const existante = panier.find((l) => l.produitId === produit.id);
    if (existante) {
      if (existante.quantite + 1 > produit.stockActuel) {
        onNotif('erreur', 'Stock insuffisant pour ce produit.');
        return;
      }
      setPanier(
        panier.map((l) =>
          l.produitId === produit.id
            ? {
                ...l,
                quantite: l.quantite + 1,
                sousTotal: (l.quantite + 1) * l.prixUnitaire,
              }
            : l
        )
      );
    } else {
      setPanier([
        ...panier,
        {
          produitId: produit.id,
          reference: produit.reference,
          nom: produit.nom,
          quantite: 1,
          prixUnitaire: produit.prixVente,
          prixAchatUnitaire: produit.prixAchat,
          sousTotal: produit.prixVente,
        },
      ]);
    }
  };

  const modifierQuantitePanier = (produitId: string, delta: number) => {
    const prod = produits.find((p) => p.id === produitId);
    const ligne = panier.find((l) => l.produitId === produitId);
    if (!prod || !ligne) return;

    const nouvelleQte = ligne.quantite + delta;
    if (nouvelleQte <= 0) {
      setPanier(panier.filter((l) => l.produitId !== produitId));
      return;
    }
    if (nouvelleQte > prod.stockActuel) {
      onNotif('erreur', 'Stock insuffisant pour ce produit.');
      return;
    }

    setPanier(
      panier.map((l) =>
        l.produitId === produitId
          ? {
              ...l,
              quantite: nouvelleQte,
              sousTotal: nouvelleQte * l.prixUnitaire,
            }
          : l
      )
    );
  };

  const retirerDuPanier = (produitId: string) => {
    setPanier(panier.filter((l) => l.produitId !== produitId));
  };

  const sousTotalPanier = useMemo(
    () => panier.reduce((s, l) => s + l.sousTotal, 0),
    [panier]
  );

  const remiseNumerique = Math.max(
    0,
    Math.min(sousTotalPanier, Math.round(Number(remise) || 0))
  );

  const totalNet = Math.max(0, sousTotalPanier - remiseNumerique);
  const coutTotal = useMemo(
    () => panier.reduce((s, l) => s + l.prixAchatUnitaire * l.quantite, 0),
    [panier]
  );
  const beneficeEstime = totalNet - coutTotal;

  const validerVente = (e: FormEvent) => {
    e.preventDefault();
    if (panier.length === 0) {
      onNotif('avertissement', 'Veuillez sélectionner au moins un produit avant de valider.');
      return;
    }

    // Vérification finale du stock
    for (const ligne of panier) {
      const prod = produits.find((p) => p.id === ligne.produitId);
      if (!prod || ligne.quantite > prod.stockActuel) {
        onNotif('erreur', 'Stock insuffisant pour ce produit.');
        return;
      }
    }

    const clientTrouve = clients.find((c) => c.id === clientId);
    const clientNom = clientTrouve ? clientTrouve.nom : 'Client de passage';

    const venteCreee = onEnregistrerVente({
      clientId,
      clientNom,
      lignes: panier,
      remise: remiseNumerique,
      modePaiement,
      note: note.trim() || undefined,
    });

    if (venteCreee) {
      setPanier([]);
      setRemise('0');
      setNote('');
      onVoirFacture(venteCreee);
    }
  };

  const exporterVentesCSV = () => {
    downloadCSV(
      `ventes-boutique-${todayISO()}.csv`,
      [
        'N° Facture',
        'Date',
        'Client',
        'Mode de paiement',
        'Sous-total (FCFA)',
        'Remise (FCFA)',
        'Total payé (FCFA)',
        'Bénéfice brut (FCFA)',
      ],
      ventesFiltrees.map((v) => [
        v.numeroFacture,
        formatDateFr(v.dateISO),
        v.clientNom,
        v.modePaiement,
        v.sousTotal,
        v.remise,
        v.total,
        v.beneficeBrut,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Sous-navigation Caisse / Historique */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSousOnglet('caisse')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              sousOnglet === 'caisse'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nouvelle vente (Caisse)
          </button>
          <button
            type="button"
            onClick={() => setSousOnglet('historique')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              sousOnglet === 'historique'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Historique et factures ({formatNombre(ventes.length)})
          </button>
        </div>

        {sousOnglet === 'historique' && (
          <button
            type="button"
            onClick={exporterVentesCSV}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Exporter les ventes (CSV)
          </button>
        )}
      </div>

      {sousOnglet === 'caisse' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Catalogue sélectionnable à gauche */}
          <div className="space-y-4 lg:col-span-7">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={rechercheProduit}
                onChange={(e) => setRechercheProduit(e.target.value)}
                placeholder="Rechercher un article à vendre par nom ou référence..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {produitsFiltres.length === 0 ? (
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Aucun produit disponible à la vente pour le moment.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Commencez par enregistrer vos articles dans la rubrique « Produits ».
                  </p>
                </div>
              ) : (
                produitsFiltres.map((prod) => {
                const enRupture = prod.stockActuel <= 0;
                const dejaDansPanier = panier.find((l) => l.produitId === prod.id);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => ajouterAuPanier(prod)}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                      enRupture
                        ? 'border-slate-200 bg-slate-50/80 opacity-75 hover:border-red-200'
                        : 'border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/20'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-mono-tabular text-slate-500">
                          {prod.reference} · {prod.categorie}
                        </p>
                        <p className="mt-1 font-medium text-slate-900 truncate">{prod.nom}</p>
                      </div>
                      {dejaDansPanier && (
                        <span className="shrink-0 font-mono-tabular text-xs font-semibold text-emerald-700">
                          ×{dejaDansPanier.quantite}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex w-full items-baseline justify-between border-t border-slate-100 pt-3">
                      <span className="font-mono-tabular text-base font-bold text-slate-900">
                        {formatFCFA(prod.prixVente)}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          enRupture
                            ? 'text-red-700'
                            : prod.stockActuel <= prod.stockMinimum
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {enRupture
                          ? 'Rupture de stock'
                          : `Stock : ${formatNombre(prod.stockActuel)}`}
                      </span>
                    </div>
                  </button>
                );
              })
              )}
            </div>
          </div>

          {/* Panier et encaissement à droite */}
          <form
            onSubmit={validerVente}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 h-fit"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-emerald-700" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Panier de vente
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500">
                {formatNombre(panier.reduce((s, l) => s + l.quantite, 0))} article(s)
              </span>
            </div>

            {/* Sélection du client */}
            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">Client</label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              >
                <option value="cli-passage">Client de passage (comptoir)</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} ({c.telephone})
                  </option>
                ))}
              </select>
            </div>

            {/* Lignes du panier */}
            <div className="mt-4 divide-y divide-slate-100">
              {panier.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-slate-500">
                    Cliquez sur un produit à gauche pour l’ajouter à la vente.
                  </p>
                </div>
              ) : (
                panier.map((ligne) => (
                  <div key={ligne.produitId} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{ligne.nom}</p>
                      <p className="text-xs font-mono-tabular text-slate-500">
                        Prix unitaire : {formatFCFA(ligne.prixUnitaire)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => modifierQuantitePanier(ligne.produitId, -1)}
                        aria-label="Diminuer la quantité"
                        className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono-tabular text-sm font-semibold text-slate-900">
                        {formatNombre(ligne.quantite)}
                      </span>
                      <button
                        type="button"
                        onClick={() => modifierQuantitePanier(ligne.produitId, 1)}
                        aria-label="Augmenter la quantité"
                        className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[92px]">
                      <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                        {formatFCFA(ligne.sousTotal)}
                      </p>
                      <button
                        type="button"
                        onClick={() => retirerDuPanier(ligne.produitId)}
                        className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Retirer
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mode de paiement et remise */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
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
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Remise (FCFA)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={remise}
                  onChange={(e) => setRemise(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-slate-700">
                Note sur le reçu (facultatif)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex. : Livraison prévue à 17 h..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>

            {/* Résumé financier */}
            <div className="mt-5 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total</span>
                <span className="font-mono-tabular">{formatFCFA(sousTotalPanier)}</span>
              </div>
              {remiseNumerique > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Remise accordée</span>
                  <span className="font-mono-tabular">-{formatFCFA(remiseNumerique)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total à encaisser</span>
                <span className="font-mono-tabular text-emerald-800">{formatFCFA(totalNet)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Bénéfice brut estimé</span>
                <span className="font-mono-tabular font-medium text-emerald-700">
                  {formatFCFA(beneficeEstime)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={panier.length === 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Check className="h-4 w-4" />
              <span>Valider la vente et générer le reçu</span>
            </button>
          </form>
        </div>
      ) : (
        /* Historique des ventes */
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={rechercheFacture}
              onChange={(e) => setRechercheFacture(e.target.value)}
              placeholder="Rechercher par numéro de facture, client ou mode de paiement..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-6 py-3.5">N° Facture</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Client</th>
                    <th className="px-4 py-3.5">Articles</th>
                    <th className="px-4 py-3.5">Paiement</th>
                    <th className="px-4 py-3.5 text-right">Total encaissé</th>
                    <th className="px-4 py-3.5 text-right">Bénéfice brut</th>
                    <th className="px-6 py-3.5 text-right">Facture / Reçu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ventesFiltrees.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-500">
                        Aucune vente trouvée.
                      </td>
                    </tr>
                  ) : (
                    ventesFiltrees.map((vente) => (
                      <tr key={vente.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono-tabular font-medium text-slate-900">
                          {vente.numeroFacture}
                        </td>
                        <td className="px-4 py-3.5 font-mono-tabular text-slate-600">
                          {formatDateFr(vente.dateISO)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-800">{vente.clientNom}</td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {vente.lignes.map((l) => `${l.quantite}× ${l.nom}`).join(', ')}
                        </td>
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
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            <span>Afficher le reçu</span>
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
      )}
    </div>
  );
}
