import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, RotateCcw, Save, Upload } from 'lucide-react';
import { ParametresBoutique } from '../types/boutique';
import { ConfirmModal } from './ConfirmModal';

interface ParametresViewProps {
  parametres: ParametresBoutique;
  onSauvegarderParametres: (nouveauxParametres: ParametresBoutique) => void;
  onSynchroniser: () => void;
  onExporterSauvegarde: () => void;
  onImporterSauvegarde: (contenuJson: string) => void;
  onReinitialiserDonnees: () => void;
}

export function ParametresView({
  parametres,
  onSauvegarderParametres,
  onSynchroniser,
  onExporterSauvegarde,
  onImporterSauvegarde,
  onReinitialiserDonnees,
}: ParametresViewProps) {
  const [form, setForm] = useState<ParametresBoutique>(parametres);
  const [confirmReinit, setConfirmReinit] = useState(false);
  const inputFichierRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(parametres);
  }, [parametres]);

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    onSauvegarderParametres(form);
  };

  const gererImportFichier = (e: ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    const lecteur = new FileReader();
    lecteur.onload = () => {
      if (typeof lecteur.result === 'string') {
        onImporterSauvegarde(lecteur.result);
      }
    };
    lecteur.readAsText(fichier, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <form
        onSubmit={soumettre}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Informations générales de la boutique
          </h2>
          <p className="text-xs text-slate-500">
            Ces informations figurent automatiquement sur vos factures, reçus de caisse et rapports financiers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Nom commercial de la boutique
            </label>
            <input
              type="text"
              required
              value={form.nomBoutique}
              onChange={(e) => setForm({ ...form, nomBoutique: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Activité / Slogan</label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Téléphone</label>
            <input
              type="text"
              value={form.telephone}
              onChange={(e) => setForm({ ...form, telephone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Adresse e-mail</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Adresse physique</label>
            <input
              type="text"
              value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Numéro RCCM</label>
            <input
              type="text"
              value={form.rccm}
              onChange={(e) => setForm({ ...form, rccm: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Numéro NIF / NINEA</label>
            <input
              type="text"
              value={form.nif}
              onChange={(e) => setForm({ ...form, nif: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Règles d’inventaire et accès gérant
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Seuil d’alerte par défaut
              </label>
              <input
                type="number"
                min="1"
                value={form.seuilAlerteParDefaut}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seuilAlerteParDefaut: Math.max(1, Number(e.target.value) || 5),
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Nom du responsable
              </label>
              <input
                type="text"
                value={form.gerantNom}
                onChange={(e) => setForm({ ...form, gerantNom: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Code PIN de connexion
              </label>
              <input
                type="text"
                maxLength={8}
                required
                value={form.codePin}
                onChange={(e) => setForm({ ...form, codePin: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            <Save className="h-4 w-4" />
            <span>Enregistrer les paramètres</span>
          </button>
        </div>
      </form>

      {/* Sauvegarde et synchronisation */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Sauvegarde et synchronisation des données
          </h3>
          <p className="text-xs text-slate-500">
            Toutes vos opérations sont enregistrées localement dans votre navigateur. Exportez une copie de sécurité régulièrement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSynchroniser}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Synchroniser maintenant</span>
          </button>

          <button
            type="button"
            onClick={onExporterSauvegarde}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            <span>Télécharger une sauvegarde</span>
          </button>

          <button
            type="button"
            onClick={() => inputFichierRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            <span>Restaurer une sauvegarde</span>
          </button>
          <input
            ref={inputFichierRef}
            type="file"
            accept="application/json,.json"
            onChange={gererImportFichier}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmReinit(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Réinitialiser les données</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        ouvert={confirmReinit}
        titre="Remettre l’application à zéro"
        message="Cette action effacera toutes les données saisies et remettra tous les montants à zéro (0 FCFA). Souhaitez-vous continuer ?"
        libelleConfirmer="Tout remettre à zéro"
        danger
        onAnnuler={() => setConfirmReinit(false)}
        onConfirmer={() => {
          onReinitialiserDonnees();
          setConfirmReinit(false);
        }}
      />
    </div>
  );
}
