import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { Achat, Fournisseur, Produit } from '../types/boutique';
import { formatFCFA, formatNombre, generateId } from '../utils/formatFr';
import { ConfirmModal } from './ConfirmModal';

interface FournisseursViewProps {
  fournisseurs: Fournisseur[];
  produits: Produit[];
  achats: Achat[];
  onAjouterFournisseur: (fournisseur: Fournisseur) => void;
  onModifierFournisseur: (fournisseur: Fournisseur) => void;
  onSupprimerFournisseur: (id: string) => void;
}

export function FournisseursView({
  fournisseurs,
  produits,
  achats,
  onAjouterFournisseur,
  onModifierFournisseur,
  onSupprimerFournisseur,
}: FournisseursViewProps) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [enEdition, setEnEdition] = useState<Fournisseur | null>(null);
  const [aSupprimer, setASupprimer] = useState<Fournisseur | null>(null);

  const [nom, setNom] = useState('');
  const [contact, setContact] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [ville, setVille] = useState('');
  const [adresse, setAdresse] = useState('');
  const [delaiLivraison, setDelaiLivraison] = useState('48 heures');

  const ouvrirAjout = () => {
    setEnEdition(null);
    setNom('');
    setContact('');
    setTelephone('');
    setEmail('');
    setVille('');
    setAdresse('');
    setDelaiLivraison('48 heures');
    setModalOuvert(true);
  };

  const ouvrirEdition = (f: Fournisseur) => {
    setEnEdition(f);
    setNom(f.nom);
    setContact(f.contact);
    setTelephone(f.telephone);
    setEmail(f.email);
    setVille(f.ville);
    setAdresse(f.adresse);
    setDelaiLivraison(f.delaiLivraison);
    setModalOuvert(true);
  };

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) return;
    if (enEdition) {
      onModifierFournisseur({
        ...enEdition,
        nom: nom.trim(),
        contact: contact.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        ville: ville.trim(),
        adresse: adresse.trim(),
        delaiLivraison: delaiLivraison.trim(),
      });
    } else {
      onAjouterFournisseur({
        id: generateId('frn'),
        nom: nom.trim(),
        contact: contact.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        ville: ville.trim(),
        adresse: adresse.trim(),
        delaiLivraison: delaiLivraison.trim(),
      });
    }
    setModalOuvert(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Répertoire des fournisseurs ({formatNombre(fournisseurs.length)})
          </h2>
          <p className="text-xs text-slate-500">
            Gérez vos partenaires d’approvisionnement, délais de livraison et volumes d’achats
          </p>
        </div>
        <button
          type="button"
          onClick={ouvrirAjout}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau fournisseur</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Fournisseur</th>
                <th className="px-4 py-3.5">Interlocuteur</th>
                <th className="px-4 py-3.5">Coordonnées</th>
                <th className="px-4 py-3.5">Délai</th>
                <th className="px-4 py-3.5 text-right">Articles liés</th>
                <th className="px-4 py-3.5 text-right">Total acheté</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fournisseurs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucun fournisseur enregistré.
                  </td>
                </tr>
              ) : (
                fournisseurs.map((f) => {
                  const nbProduits = produits.filter((p) => p.fournisseurId === f.id).length;
                  const volumeAchats = achats
                    .filter((a) => a.fournisseurId === f.id)
                    .reduce((s, a) => s + a.total, 0);

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-900">{f.nom}</p>
                        <p className="text-xs text-slate-500">
                          {f.ville} · {f.adresse}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-800">{f.contact || '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p className="font-mono-tabular">{f.telephone}</p>
                        <p>{f.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{f.delaiLivraison}</td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                        {formatNombre(nbProduits)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                        {formatFCFA(volumeAchats)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => ouvrirEdition(f)}
                            aria-label={`Modifier ${f.nom}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setASupprimer(f)}
                            aria-label={`Supprimer ${f.nom}`}
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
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

      {modalOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {enEdition ? 'Modifier le fournisseur' : 'Ajouter un fournisseur'}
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
                  Raison sociale ou nom du fournisseur
                </label>
                <input
                  type="text"
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Nom du contact
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Téléphone</label>
                  <input
                    type="text"
                    required
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Adresse e-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Délai moyen de livraison
                  </label>
                  <input
                    type="text"
                    value={delaiLivraison}
                    onChange={(e) => setDelaiLivraison(e.target.value)}
                    placeholder="Ex. : 48 heures"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Ville</label>
                  <input
                    type="text"
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Adresse</label>
                  <input
                    type="text"
                    value={adresse}
                    onChange={(e) => setAdresse(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>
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
                  {enEdition ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        ouvert={Boolean(aSupprimer)}
        titre="Supprimer le fournisseur"
        message={
          aSupprimer
            ? `Souhaitez-vous supprimer le fournisseur « ${aSupprimer.nom} » de votre répertoire ?`
            : ''
        }
        libelleConfirmer="Supprimer"
        danger
        onAnnuler={() => setASupprimer(null)}
        onConfirmer={() => {
          if (aSupprimer) {
            onSupprimerFournisseur(aSupprimer.id);
            setASupprimer(null);
          }
        }}
      />
    </div>
  );
}
