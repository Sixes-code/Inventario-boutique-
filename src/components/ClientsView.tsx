import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Client, Vente } from '../types/boutique';
import { formatDateFr, formatFCFA, formatNombre, generateId, todayISO } from '../utils/formatFr';
import { ConfirmModal } from './ConfirmModal';

interface ClientsViewProps {
  clients: Client[];
  ventes: Vente[];
  onAjouterClient: (client: Client) => void;
  onModifierClient: (client: Client) => void;
  onSupprimerClient: (id: string) => void;
}

export function ClientsView({
  clients,
  ventes,
  onAjouterClient,
  onModifierClient,
  onSupprimerClient,
}: ClientsViewProps) {
  const [recherche, setRecherche] = useState('');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [enEdition, setEnEdition] = useState<Client | null>(null);
  const [aSupprimer, setASupprimer] = useState<Client | null>(null);

  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [adresse, setAdresse] = useState('');

  const clientsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return clients.filter(
      (c) =>
        !q ||
        c.nom.toLowerCase().includes(q) ||
        c.telephone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [clients, recherche]);

  const ouvrirAjout = () => {
    setEnEdition(null);
    setNom('');
    setTelephone('');
    setEmail('');
    setAdresse('');
    setModalOuvert(true);
  };

  const ouvrirEdition = (c: Client) => {
    setEnEdition(c);
    setNom(c.nom);
    setTelephone(c.telephone);
    setEmail(c.email);
    setAdresse(c.adresse);
    setModalOuvert(true);
  };

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) return;
    if (enEdition) {
      onModifierClient({
        ...enEdition,
        nom: nom.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        adresse: adresse.trim(),
      });
    } else {
      onAjouterClient({
        id: generateId('cli'),
        nom: nom.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        adresse: adresse.trim(),
        dateInscriptionISO: todayISO(),
      });
    }
    setModalOuvert(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un client par nom, téléphone ou e-mail..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <button
          type="button"
          onClick={ouvrirAjout}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau client</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-3.5">Nom du client</th>
                <th className="px-4 py-3.5">Coordonnées</th>
                <th className="px-4 py-3.5">Adresse</th>
                <th className="px-4 py-3.5 text-right">Achats</th>
                <th className="px-4 py-3.5 text-right">Total dépensé</th>
                <th className="px-4 py-3.5">Dernier achat</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientsFiltres.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aucun client trouvé.
                  </td>
                </tr>
              ) : (
                clientsFiltres.map((client) => {
                  const ventesClient = ventes.filter((v) => v.clientId === client.id);
                  const totalDepense = ventesClient.reduce((s, v) => s + v.total, 0);
                  const dernierAchat = ventesClient
                    .map((v) => v.dateISO)
                    .sort()
                    .reverse()[0];

                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-900">{client.nom}</p>
                        <p className="text-xs text-slate-500">
                          Inscrit le {formatDateFr(client.dateInscriptionISO)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p className="font-mono-tabular">{client.telephone}</p>
                        <p>{client.email || '—'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{client.adresse || '—'}</td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-700">
                        {formatNombre(ventesClient.length)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-emerald-800">
                        {formatFCFA(totalDepense)}
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-slate-600">
                        {dernierAchat ? formatDateFr(dernierAchat) : 'Aucun achat'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => ouvrirEdition(client)}
                            aria-label={`Modifier ${client.nom}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setASupprimer(client)}
                            aria-label={`Supprimer ${client.nom}`}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {enEdition ? 'Modifier la fiche client' : 'Nouveau client'}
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
                <label className="block text-xs font-medium text-slate-700">Nom complet</label>
                <input
                  type="text"
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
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

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Adresse e-mail (facultatif)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Adresse</label>
                <input
                  type="text"
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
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
                  {enEdition ? 'Enregistrer' : 'Créer la fiche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        ouvert={Boolean(aSupprimer)}
        titre="Supprimer le client"
        message={
          aSupprimer
            ? `Voulez-vous supprimer « ${aSupprimer.nom} » de votre fichier clients ?`
            : ''
        }
        libelleConfirmer="Supprimer"
        danger
        onAnnuler={() => setASupprimer(null)}
        onConfirmer={() => {
          if (aSupprimer) {
            onSupprimerClient(aSupprimer.id);
            setASupprimer(null);
          }
        }}
      />
    </div>
  );
}
