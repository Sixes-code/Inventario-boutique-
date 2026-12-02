import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  ouvert: boolean;
  titre: string;
  message: string;
  libelleConfirmer?: string;
  libelleAnnuler?: string;
  danger?: boolean;
  onConfirmer: () => void;
  onAnnuler: () => void;
}

export function ConfirmModal({
  ouvert,
  titre,
  message,
  libelleConfirmer = 'Confirmer',
  libelleAnnuler = 'Annuler',
  danger = false,
  onConfirmer,
  onAnnuler,
}: ConfirmModalProps) {
  if (!ouvert) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-confirm-titre"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                danger ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 id="modal-confirm-titre" className="text-base font-semibold text-slate-900">
              {titre}
            </h3>
          </div>
          <button
            type="button"
            onClick={onAnnuler}
            aria-label="Fermer la fenêtre"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onAnnuler}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {libelleAnnuler}
          </button>
          <button
            type="button"
            onClick={onConfirmer}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {libelleConfirmer}
          </button>
        </div>
      </div>
    </div>
  );
}
