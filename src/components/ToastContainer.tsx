import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastMessage } from '../types/boutique';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex max-w-md flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const styles = {
          succes: 'border-emerald-200 bg-white text-slate-900',
          erreur: 'border-red-200 bg-white text-slate-900',
          avertissement: 'border-amber-200 bg-white text-slate-900',
          info: 'border-slate-200 bg-white text-slate-900',
        }[toast.type];

        const icon = {
          succes: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
          erreur: <XCircle className="h-5 w-5 shrink-0 text-red-600" />,
          avertissement: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
          info: <Info className="h-5 w-5 shrink-0 text-slate-600" />,
        }[toast.type];

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-sm transition-all duration-150 ${styles}`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 text-sm font-medium leading-snug text-slate-800">{toast.texte}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fermer la notification"
              className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
