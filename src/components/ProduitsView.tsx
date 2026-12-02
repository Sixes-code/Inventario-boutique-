import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Fournisseur, Produit } from '../types/boutique';
import {
  formatDateFr,
  formatFCFA,
  formatNombre,
  formatPourcent,
  generateId,
  todayISO,
} from '../utils/formatFr';
import { ConfirmModal } from './ConfirmModal';

interface ProduitsViewProps {
  produits: Produit[];
  fournisseurs: Fournisseur[];
  seuilParDefaut: number;
  onAjouterProduit: (produit: Produit) => boolean;
  onModifierProduit: (produit: Produit) => void;
  onSupprimerProduit: (id: string) => void;
  onNotif: (type: 'succes' | 'erreur' | 'avertissement' | 'info', texte: string) => void;
}

const CATEGORIES_SUGGEREES = [
  'Prêt-à-porter',
  'Maroquinerie',
  'Chaussures',
  'Cosmétiques',
  'Accessoires',
  'Électronique',
  'Alimentation',
  'Autres',
];

export function ProduitsView({
  produits,
  fournisseurs,
  seuilParDefaut,
  onAjouterProduit,
  onModifierProduit,
  onSupprimerProduit,
  onNotif,
}: ProduitsViewProps) {
  const [recherche, setRecherche] = useState('');
  const [categorieFiltre, setCategorieFiltre] = useState('Toutes');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [produitEnEdition, setProduitEnEdition] = useState<Produit | null>(null);
  const [produitASupprimer, setProduitASupprimer] = useState<Produit | null>(null);

  const [reference, setReference] = useState('');
  const [nom, setNom] = useState('');
  const [categorie, setCategorie] = useState('Prêt-à-porter');
  const [prixAchat, setPrixAchat] = useState('');
  const [prixVente, setPrixVente] = useState('');
  const [stockActuel, setStockActuel] = useState('');
  const [stockMinimum, setStockMinimum] = useState(String(seuilParDefaut));
  const [unite, setUnite] = useState('Pièce');
  const [fournisseurId, setFournisseurId] = useState(fournisseurs[0]?.id ?? '');
  const [erreurForm, setErreurForm] = useState('');

  const categoriesDisponibles = useMemo(() => {
    const setCat = new Set(produits.map((p) => p.categorie));
    return ['Toutes', ...Array.from(setCat)];
  }, [produits]);

  const produitsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return produits.filter((p) => {
      const correspondCat =
        categorieFiltre === 'Toutes' || p.categorie === categorieFiltre;
      const correspondTexte =
        !q ||
        p.nom.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        p.categorie.toLowerCase().includes(q);
      return correspondCat && correspondTexte;
    });
  }, [produits, recherche, categorieFiltre]);

  const ouvrirAjout = () => {
    setProduitEnEdition(null);
    setReference(`PRD-${String(produits.length + 1).padStart(3, '0')}`);
    setNom('');
    setCategorie('Prêt-à-porter');
    setPrixAchat('');
    setPrixVente('');
    setStockActuel('0');
    setStockMinimum(String(seuilParDefaut));
    setUnite('Pièce');
    setFournisseurId(fournisseurs[0]?.id ?? '');
    setErreurForm('');
    setModalOuvert(true);
  };

  const ouvrirEdition = (prod: Produit) => {
    setProduitEnEdition(prod);
    setReference(prod.reference);
    setNom(prod.nom);
    setCategorie(prod.categorie);
    setPrixAchat(String(prod.prixAchat));
    setPrixVente(String(prod.prixVente));
    setStockActuel(String(prod.stockActuel));
    setStockMinimum(String(prod.stockMinimum));
    setUnite(prod.unite);
    setFournisseurId(prod.fournisseurId);
    setErreurForm('');
    setModalOuvert(true);
  };

  const soumettreFormulaire = (e: FormEvent) => {
    e.preventDefault();
    const nomPropre = nom.trim();
    const refPropre = reference.trim().toUpperCase();
    const achatNum = Number(prixAchat);
    const venteNum = Number(prixVente);
    const stockNum = Number(stockActuel);
    const seuilNum = Number(stockMinimum);

    if (!nomPropre || !refPropre) {
      setErreurForm('Veuillez renseigner la référence et le nom du produit.');
      return;
    }
    if (!Number.isFinite(achatNum) || achatNum < 0 || !Number.isFinite(venteNum) || venteNum <= 0) {
      setErreurForm('Veuillez saisir un prix d’achat et un prix de vente valides en FCFA.');
      return;
    }
    if (!Number.isFinite(stockNum) || stockNum < 0 || !Number.isFinite(seuilNum) || seuilNum < 0) {
      setErreurForm('Les quantités de stock doivent être des nombres positifs ou nuls.');
      return;
    }

    if (produitEnEdition) {
      const doublon = produits.some(
        (p) =>
          p.id !== produitEnEdition.id &&
          (p.nom.trim().toLowerCase() === nomPropre.toLowerCase() ||
            p.reference.trim().toLowerCase() === refPropre.toLowerCase())
      );
      if (doublon) {
        setErreurForm('Ce produit existe déjà dans votre inventaire.');
        onNotif('erreur', 'Ce produit existe déjà dans votre inventaire.');
        return;
      }
      onModifierProduit({
        ...produitEnEdition,
        reference: refPropre,
        nom: nomPropre,
        categorie,
        prixAchat: achatNum,
        prixVente: venteNum,
        stockActuel: stockNum,
        stockMinimum: seuilNum,
        unite: unite.trim() || 'Pièce',
        fournisseurId,
        dateMiseAJour: todayISO(),
      });
      setModalOuvert(false);
    } else {
      const nouveau: Produit = {
        id: generateId('prd'),
        reference: refPropre,
        nom: nomPropre,
        categorie,
        prixAchat: achatNum,
        prixVente: venteNum,
        stockActuel: stockNum,
        stockMinimum: seuilNum,
        unite: unite.trim() || 'Pièce',
        fournisseurId,
        dateMiseAJour: todayISO(),
      };
      const ok = onAjouterProduit(nouveau);
      if (!ok) {
        setErreurForm('Ce produit existe déjà dans votre inventaire.');
        return;
      }
      setModalOuvert(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barre de recherche, filtres et bouton principal */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un produit par nom, référence ou catégorie..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <button
          type="button"
          onClick={ouvrirAjout}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau produit</span>
        </button>
      </div>

      {/* Onglets de catégories */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/60 p-1 w-fit">
        {categoriesDisponibles.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategorieFiltre(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              categorieFiltre === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tableau du catalogue produits */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Référence</th>
                <th className="px-4 py-3.5">Produit</th>
                <th className="px-4 py-3.5 text-right">Prix d’achat</th>
                <th className="px-4 py-3.5 text-right">Prix de vente</th>
                <th className="px-4 py-3.5 text-right">Marge bénéficiaire</th>
                <th className="px-4 py-3.5 text-right">Stock</th>
                <th className="px-4 py-3.5">Mise à jour</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {produitsFiltres.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Aucun produit ne correspond à votre recherche.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Modifiez votre filtre ou ajoutez un nouvel article à votre catalogue.
                    </p>
                  </td>
                </tr>
              ) : (
                produitsFiltres.map((prod) => {
                  const margeMontant = prod.prixVente - prod.prixAchat;
                  const margePct =
                    prod.prixVente > 0 ? (margeMontant / prod.prixVente) * 100 : 0;
                  const estRupture = prod.stockActuel === 0;
                  const estFaible =
                    prod.stockActuel > 0 && prod.stockActuel <= prod.stockMinimum;

                  return (
                    <tr key={prod.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-mono-tabular text-xs font-medium text-slate-600">
                        {prod.reference}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{prod.nom}</p>
                        <p className="text-xs text-slate-500">
                          {prod.categorie} · Unité : {prod.unite}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-600">
                        {formatFCFA(prod.prixAchat)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                        {formatFCFA(prod.prixVente)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <p className="font-mono-tabular font-medium text-emerald-700">
                          +{formatFCFA(margeMontant)}
                        </p>
                        <p className="font-mono-tabular text-xs text-slate-500">
                          {formatPourcent(margePct)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span
                          className={`font-mono-tabular font-semibold ${
                            estRupture
                              ? 'text-red-700'
                              : estFaible
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {formatNombre(prod.stockActuel)}
                        </span>
                        <p className="text-xs text-slate-500">
                          {estRupture
                            ? 'Rupture'
                            : estFaible
                            ? 'Stock faible'
                            : 'Disponible'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-slate-500">
                        {formatDateFr(prod.dateMiseAJour)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => ouvrirEdition(prod)}
                            aria-label={`Modifier ${prod.nom}`}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProduitASupprimer(prod)}
                            aria-label={`Supprimer ${prod.nom}`}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal ajout / modification de produit */}
      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {produitEnEdition ? 'Modifier le produit' : 'Ajouter un nouveau produit'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOuvert(false)}
                aria-label="Fermer le formulaire"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={soumettreFormulaire} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Référence article
                  </label>
                  <input
                    type="text"
                    required
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Ex. : ROB-009"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Nom du produit
                  </label>
                  <input
                    type="text"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. : Ensemble lin beige deux pièces"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Catégorie
                  </label>
                  <select
                    value={categorie}
                    onChange={(e) => setCategorie(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  >
                    {CATEGORIES_SUGGEREES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Unité de mesure
                  </label>
                  <input
                    type="text"
                    value={unite}
                    onChange={(e) => setUnite(e.target.value)}
                    placeholder="Pièce, Paire, Flacon..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Fournisseur principal
                  </label>
                  <select
                    value={fournisseurId}
                    onChange={(e) => setFournisseurId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  >
                    <option value="">Aucun fournisseur défini</option>
                    {fournisseurs.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Prix d’achat unitaire (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={prixAchat}
                    onChange={(e) => setPrixAchat(e.target.value)}
                    placeholder="Ex. : 12 000"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Prix de vente unitaire (FCFA)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={prixVente}
                    onChange={(e) => setPrixVente(e.target.value)}
                    placeholder="Ex. : 22 000"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Quantité en stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={stockActuel}
                    onChange={(e) => setStockActuel(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Seuil d’alerte de stock minimum
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={stockMinimum}
                    onChange={(e) => setStockMinimum(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {Number(prixVente) > 0 && Number(prixAchat) >= 0 && (
                <div className="rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                  Marge bénéficiaire unitaire estimée :{' '}
                  <strong className="font-mono-tabular text-emerald-700">
                    {formatFCFA(Number(prixVente) - Number(prixAchat))}
                  </strong>{' '}
                  ({formatPourcent(((Number(prixVente) - Number(prixAchat)) / Number(prixVente)) * 100)})
                </div>
              )}

              {erreurForm && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {erreurForm}
                </div>
              )}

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
                  {produitEnEdition ? 'Enregistrer les modifications' : 'Ajouter au catalogue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        ouvert={Boolean(produitASupprimer)}
        titre="Supprimer le produit"
        message={
          produitASupprimer
            ? `Voulez-vous vraiment supprimer « ${produitASupprimer.nom} » de votre catalogue ? Cette action est définitive.`
            : ''
        }
        libelleConfirmer="Supprimer définitivement"
        danger
        onAnnuler={() => setProduitASupprimer(null)}
        onConfirmer={() => {
          if (produitASupprimer) {
            onSupprimerProduit(produitASupprimer.id);
            setProduitASupprimer(null);
          }
        }}
      />
    </div>
  );
}
