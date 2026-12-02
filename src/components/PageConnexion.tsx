import { FormEvent, useState } from 'react';
import { Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { ParametresBoutique } from '../types/boutique';

interface PageConnexionProps {
  parametres: ParametresBoutique;
  onConnexionReussie: () => void;
}

export function PageConnexion({ parametres, onConnexionReussie }: PageConnexionProps) {
  const [identifiant, setIdentifiant] = useState(parametres.gerantNom);
  const [codePin, setCodePin] = useState('');
  const [erreur, setErreur] = useState('');
  const [imageErreur, setImageErreur] = useState(false);

  const gererSoumission = (e: FormEvent) => {
    e.preventDefault();
    if (!identifiant.trim()) {
      setErreur('Veuillez saisir votre nom ou identifiant de session.');
      return;
    }
    if (codePin.trim() !== parametres.codePin) {
      setErreur('Code confidentiel incorrect. Veuillez réessayer.');
      return;
    }
    setErreur('');
    onConnexionReussie();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
            {!imageErreur ? (
              <img
                src="/src/assets/images/avatar_gerante_boutique_1796216908794.jpg"
                alt={parametres.gerantNom}
                referrerPolicy="no-referrer"
                onError={() => setImageErreur(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-slate-700">
                {parametres.gerantNom
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}
          </div>

          <h1 className="mt-4 font-display text-xl font-bold tracking-tight text-slate-900">
            INVENTARIO BOUTIQUE
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Connexion à l’espace de gestion · {parametres.nomBoutique}
          </p>
        </div>

        <form onSubmit={gererSoumission} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="champ-identifiant"
              className="block text-sm font-medium text-slate-700"
            >
              Identifiant de la session
            </label>
            <input
              id="champ-identifiant"
              type="text"
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              placeholder="Nom de la gérante ou du vendeur"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div>
            <label htmlFor="champ-pin" className="block text-sm font-medium text-slate-700">
              Code confidentiel d’accès
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="champ-pin"
                type="password"
                inputMode="numeric"
                value={codePin}
                onChange={(e) => {
                  setCodePin(e.target.value);
                  if (erreur) setErreur('');
                }}
                placeholder="Saisissez votre code (par défaut : 1234)"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>

          {erreur && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {erreur}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <span>Ouvrir la session boutique</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          <span>Code d’accès initial configuré : {parametres.codePin}</span>
        </div>
      </div>
    </div>
  );
}
