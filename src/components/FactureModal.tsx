import { Download, Printer, X } from 'lucide-react';
import { ParametresBoutique, Vente } from '../types/boutique';
import { formatDateFr, formatFCFA, formatNombre } from '../utils/formatFr';

interface FactureModalProps {
  vente: Vente | null;
  parametres: ParametresBoutique;
  onFermer: () => void;
}

export function FactureModal({ vente, parametres, onFermer }: FactureModalProps) {
  if (!vente) return null;

  const telechargerRecu = () => {
    const lignesTexte = [
      `==================================================`,
      `${parametres.nomBoutique.toUpperCase()}`,
      `${parametres.adresse}`,
      `Tél. : ${parametres.telephone} | E-mail : ${parametres.email}`,
      `RCCM : ${parametres.rccm} | NIF : ${parametres.nif}`,
      `==================================================`,
      `FACTURE / REÇU N° : ${vente.numeroFacture}`,
      `Date : ${formatDateFr(vente.dateISO)}`,
      `Client : ${vente.clientNom}`,
      `Mode de paiement : ${vente.modePaiement}`,
      `Statut : ${vente.statut}`,
      `--------------------------------------------------`,
      `DÉTAIL DES ARTICLES :`,
      ...vente.lignes.map(
        (l) =>
          `- ${l.nom} (${l.reference})\n  ${formatNombre(l.quantite)} x ${formatFCFA(
            l.prixUnitaire
          )} = ${formatFCFA(l.sousTotal)}`
      ),
      `--------------------------------------------------`,
      `Sous-total : ${formatFCFA(vente.sousTotal)}`,
      ...(vente.remise > 0 ? [`Remise accordée : -${formatFCFA(vente.remise)}`] : []),
      `TOTAL NET À PAYER : ${formatFCFA(vente.total)}`,
      `==================================================`,
      `Merci pour votre achat et votre confiance !`,
      `Document généré par INVENTARIO BOUTIQUE`,
    ].join('\n');

    const blob = new Blob([lignesTexte], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = `${vente.numeroFacture}.txt`;
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            Facture et reçu de caisse · {vente.numeroFacture}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={telechargerRecu}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Télécharger
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              Imprimer
            </button>
            <button
              type="button"
              onClick={onFermer}
              aria-label="Fermer le reçu"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {/* En-tête de la boutique */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div>
              <p className="font-display text-xl font-bold text-slate-900">
                {parametres.nomBoutique}
              </p>
              <p className="mt-1 text-sm text-slate-600">{parametres.slogan}</p>
              <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                <p>{parametres.adresse}</p>
                <p>
                  Tél. : {parametres.telephone} · {parametres.email}
                </p>
                <p>
                  RCCM : {parametres.rccm} · NIF : {parametres.nif}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-medium text-slate-500">Reçu de vente</p>
              <p className="mt-0.5 font-mono-tabular text-base font-semibold text-slate-900">
                {vente.numeroFacture}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Date : <span className="font-mono-tabular">{formatDateFr(vente.dateISO)}</span>
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                Statut :{' '}
                <span className="font-medium text-emerald-700">{vente.statut}</span>
              </p>
            </div>
          </div>

          {/* Informations client et paiement */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Client facturé</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{vente.clientNom}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mode de règlement</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{vente.modePaiement}</p>
            </div>
          </div>

          {/* Tableau des articles */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Désignation</th>
                  <th className="px-3 py-2.5 text-right">Quantité</th>
                  <th className="px-3 py-2.5 text-right">Prix unitaire</th>
                  <th className="py-2.5 pl-3 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vente.lignes.map((ligne, index) => (
                  <tr key={`${ligne.produitId}-${index}`}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{ligne.nom}</p>
                      <p className="text-xs text-slate-500">Réf. : {ligne.reference}</p>
                    </td>
                    <td className="px-3 py-3 text-right font-mono-tabular text-slate-700">
                      {formatNombre(ligne.quantite)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-tabular text-slate-700">
                      {formatFCFA(ligne.prixUnitaire)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono-tabular font-medium text-slate-900">
                      {formatFCFA(ligne.sousTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totaux */}
          <div className="flex flex-col items-end border-t border-slate-200 pt-4">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total</span>
                <span className="font-mono-tabular">{formatFCFA(vente.sousTotal)}</span>
              </div>
              {vente.remise > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Remise commerciale</span>
                  <span className="font-mono-tabular text-amber-700">
                    -{formatFCFA(vente.remise)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total payé</span>
                <span className="font-mono-tabular text-emerald-800">{formatFCFA(vente.total)}</span>
              </div>
            </div>
          </div>

          {vente.note && (
            <p className="rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              Observation : {vente.note}
            </p>
          )}

          <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            <p className="font-medium text-slate-700">
              Merci pour votre confiance et à très bientôt chez {parametres.nomBoutique}.
            </p>
            <p className="mt-1">
              Les échanges sont acceptés sous 7 jours sur présentation de ce reçu.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
