import { FormEvent, useMemo, useState } from 'react';
import { ArrowDownUp, Download, Search, X } from 'lucide-react';
import { MouvementStock, Produit } from '../types/boutique';
import {
  downloadCSV,
  formatDateFr,
  formatFCFA,
  formatNombre,
  todayISO,
} from '../utils/formatFr';

interface InventaireViewProps {
  produits: Produit[];
  mouvements: MouvementStock[];
  onAjusterStock: (
    produitId: string,
    type: 'entree' | 'sortie' | 'ajustement',
    quantite: number,
    motif: string
  ) => void;
}

type FiltreStock = 'tous' | 'normal' | 'faible' | 'rupture';

export function InventaireView({
  produits,
  mouvements,
  onAjusterStock,
}: InventaireViewProps) {
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<FiltreStock>('tous');
  const [produitAjustement, setProduitAjustement] = useState<Produit | null>(null);
  const [typeMouvement, setTypeMouvement] = useState<'entree' | 'sortie' | 'ajustement'>('entree');
  const [quantite, setQuantite] = useState('1');
  const [motif, setMotif] = useState('');

  const resume = useMemo(() => {
    const valeurAchat = produits.reduce((s, p) => s + p.prixAchat * p.stockActuel, 0);
    const valeurVente = produits.reduce((s, p) => s + p.prixVente * p.stockActuel, 0);
    const totalUnites = produits.reduce((s, p) => s + p.stockActuel, 0);
    const nbAlertes = produits.filter((p) => p.stockActuel > 0 && p.stockActuel <= p.stockMinimum).length;
    const nbRuptures = produits.filter((p) => p.stockActuel === 0).length;
    return { valeurAchat, valeurVente, totalUnites, nbAlertes, nbRuptures };
  }, [produits]);

  const produitsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return produits.filter((p) => {
      const correspondTexte =
        !q ||
        p.nom.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q);
      if (!correspondTexte) return false;
      if (filtre === 'rupture') return p.stockActuel === 0;
      if (filtre === 'faible') return p.stockActuel > 0 && p.stockActuel <= p.stockMinimum;
      if (filtre === 'normal') return p.stockActuel > p.stockMinimum;
      return true;
    });
  }, [produits, recherche, filtre]);

  const ouvrirAjustement = (prod: Produit) => {
    setProduitAjustement(prod);
    setTypeMouvement('entree');
    setQuantite('1');
    setMotif('Contrôle d’inventaire physique');
  };

  const validerAjustement = (e: FormEvent) => {
    e.preventDefault();
    if (!produitAjustement) return;
    const qte = Math.max(0, Math.round(Number(quantite)));
    if (typeMouvement !== 'ajustement' && qte <= 0) return;
    onAjusterStock(
      produitAjustement.id,
      typeMouvement,
      qte,
      motif.trim() || 'Ajustement manuel de stock'
    );
    setProduitAjustement(null);
  };

  const exporterInventaireCSV = () => {
    downloadCSV(
      `inventaire-boutique-${todayISO()}.csv`,
      [
        'Référence',
        'Produit',
        'Catégorie',
        'Stock actuel',
        'Seuil minimum',
        'Prix d’achat (FCFA)',
        'Prix de vente (FCFA)',
        'Valeur en stock (FCFA)',
        'État du stock',
      ],
      produitsFiltres.map((p) => [
        p.reference,
        p.nom,
        p.categorie,
        p.stockActuel,
        p.stockMinimum,
        p.prixAchat,
        p.prixVente,
        p.prixAchat * p.stockActuel,
        p.stockActuel === 0
          ? 'Rupture de stock'
          : p.stockActuel <= p.stockMinimum
          ? 'Stock bientôt épuisé'
          : 'Stock normal',
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Indicateurs de valorisation de l'inventaire */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Unités en stock</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatNombre(resume.totalUnites)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Réparties sur {formatNombre(produits.length)} références
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Valeur au prix d’achat</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatFCFA(resume.valeurAchat)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Capital immobilisé en rayon</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Valeur au prix de vente</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-800">
            {formatFCFA(resume.valeurVente)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Chiffre d’affaires potentiel</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Alertes et ruptures</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-amber-700">
            {formatNombre(resume.nbAlertes + resume.nbRuptures)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatNombre(resume.nbAlertes)} faible(s) · {formatNombre(resume.nbRuptures)} rupture(s)
          </p>
        </div>
      </div>

      {/* Contrôles de recherche, filtre et export */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Filtrer l’inventaire..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: 'tous', libelle: 'Tous' },
              { id: 'normal', libelle: 'Stock normal' },
              { id: 'faible', libelle: 'Stock faible' },
              { id: 'rupture', libelle: 'Rupture' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltre(tab.id as FiltreStock)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filtre === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.libelle}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={exporterInventaireCSV}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Exporter l’inventaire (CSV)</span>
        </button>
      </div>

      {/* Tableau de l'état des stocks */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Référence</th>
                <th className="px-4 py-3.5">Produit</th>
                <th className="px-4 py-3.5 text-right">Stock actuel</th>
                <th className="px-4 py-3.5 text-right">Seuil minimum</th>
                <th className="px-4 py-3.5">État</th>
                <th className="px-4 py-3.5 text-right">Valeur (achat)</th>
                <th className="px-6 py-3.5 text-right">Ajustement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {produitsFiltres.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucun produit dans votre inventaire pour le moment.
                  </td>
                </tr>
              ) : (
                produitsFiltres.map((prod) => {
                  const estRupture = prod.stockActuel === 0;
                  const estFaible = prod.stockActuel > 0 && prod.stockActuel <= prod.stockMinimum;

                  return (
                    <tr key={prod.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-mono-tabular text-xs text-slate-500">
                        {prod.reference}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{prod.nom}</p>
                        <p className="text-xs text-slate-500">{prod.categorie}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                        {formatNombre(prod.stockActuel)} {prod.unite.toLowerCase()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-600">
                        {formatNombre(prod.stockMinimum)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium">
                        {estRupture ? (
                          <span className="text-red-700">Rupture de stock</span>
                        ) : estFaible ? (
                          <span className="text-amber-700">
                            Attention : votre stock est bientôt épuisé
                          </span>
                        ) : (
                          <span className="text-emerald-700">Stock normal</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-medium text-slate-900">
                        {formatFCFA(prod.prixAchat * prod.stockActuel)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => ouvrirAjustement(prod)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                        >
                          <ArrowDownUp className="h-3.5 w-3.5" />
                          <span>Ajuster</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historique des mouvements de stock */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Historique des mouvements de stock
          </h3>
          <p className="text-xs text-slate-500">
            Traçabilité complète des entrées, sorties et inventaires physiques
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Produit</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Quantité</th>
                <th className="px-4 py-3 text-right">Avant → Après</th>
                <th className="px-6 py-3">Motif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mouvements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                    Aucun mouvement de stock enregistré.
                  </td>
                </tr>
              ) : (
                mouvements.slice(0, 20).map((mvt) => (
                  <tr key={mvt.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-mono-tabular text-xs text-slate-600">
                      {formatDateFr(mvt.dateISO)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{mvt.produitNom}</td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {mvt.type === 'entree' ? (
                        <span className="text-emerald-700">Entrée</span>
                      ) : mvt.type === 'sortie' ? (
                        <span className="text-red-700">Sortie</span>
                      ) : (
                        <span className="text-amber-700">Inventaire</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-medium text-slate-900">
                      {mvt.type === 'entree' ? '+' : mvt.type === 'sortie' ? '-' : ''}
                      {formatNombre(mvt.quantite)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-xs text-slate-600">
                      {formatNombre(mvt.stockAvant)} → {formatNombre(mvt.stockApres)}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600">{mvt.motif}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal d'ajustement de stock */}
      {produitAjustement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Ajustement de stock
                </h3>
                <p className="text-xs text-slate-500">
                  {produitAjustement.nom} · Stock actuel :{' '}
                  {formatNombre(produitAjustement.stockActuel)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProduitAjustement(null)}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={validerAjustement} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Type d’opération
                </label>
                <select
                  value={typeMouvement}
                  onChange={(e) =>
                    setTypeMouvement(e.target.value as 'entree' | 'sortie' | 'ajustement')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                >
                  <option value="entree">Entrée manuelle (ajout au stock)</option>
                  <option value="sortie">Sortie manuelle (retrait / perte)</option>
                  <option value="ajustement">Inventaire physique (définir le nouveau stock)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {typeMouvement === 'ajustement'
                    ? 'Nouvelle quantité réelle en rayon'
                    : 'Quantité à modifier'}
                </label>
                <input
                  type="number"
                  min={typeMouvement === 'ajustement' ? '0' : '1'}
                  required
                  value={quantite}
                  onChange={(e) => setQuantite(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Motif de l’ajustement
                </label>
                <input
                  type="text"
                  required
                  value={motif}
                  onChange={(e) => setMotif(e.target.value)}
                  placeholder="Ex. : Contrôle physique, article endommagé..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setProduitAjustement(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Valider l’ajustement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
