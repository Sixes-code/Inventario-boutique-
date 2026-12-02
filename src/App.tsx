import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Lock,
  Menu,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { AchatsView } from './components/AchatsView';
import { ClientsView } from './components/ClientsView';
import { DepensesView } from './components/DepensesView';
import { FactureModal } from './components/FactureModal';
import { FournisseursView } from './components/FournisseursView';
import { InventaireView } from './components/InventaireView';
import { PageConnexion } from './components/PageConnexion';
import { ParametresView } from './components/ParametresView';
import { ProduitsView } from './components/ProduitsView';
import { RapportsView } from './components/RapportsView';
import { TableauDeBord } from './components/TableauDeBord';
import { ToastContainer } from './components/ToastContainer';
import { TresorerieView } from './components/TresorerieView';
import { VentesView } from './components/VentesView';
import { creerDonneesInitiales, EtatBoutique } from './data/initialData';
import {
  Achat,
  Client,
  Depense,
  Fournisseur,
  LigneVente,
  ModePaiement,
  MouvementStock,
  NotificationBoutique,
  OngletNavigation,
  ParametresBoutique,
  Produit,
  ToastMessage,
  Vente,
} from './types/boutique';
import {
  formatDateFr,
  formatFCFA,
  formatNombre,
  generateId,
  isSameDay,
  isSameMonth,
  todayISO,
} from './utils/formatFr';

const CLE_STOCKAGE = 'inventario_boutique_etat_v3';

function chargerEtatInitial(): EtatBoutique {
  try {
    localStorage.removeItem('inventario_boutique_etat_v1');
    localStorage.removeItem('inventario_boutique_etat_v2');
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (!brut) return creerDonneesInitiales();
    const parse = JSON.parse(brut) as Partial<EtatBoutique>;
    const defaut = creerDonneesInitiales();
    return {
      produits: Array.isArray(parse.produits) ? parse.produits : defaut.produits,
      mouvementsStock: Array.isArray(parse.mouvementsStock)
        ? parse.mouvementsStock
        : defaut.mouvementsStock,
      ventes: Array.isArray(parse.ventes) ? parse.ventes : defaut.ventes,
      achats: Array.isArray(parse.achats) ? parse.achats : defaut.achats,
      depenses: Array.isArray(parse.depenses) ? parse.depenses : defaut.depenses,
      fournisseurs: Array.isArray(parse.fournisseurs)
        ? parse.fournisseurs
        : defaut.fournisseurs,
      clients: Array.isArray(parse.clients) ? parse.clients : defaut.clients,
      parametres: parse.parametres ? { ...defaut.parametres, ...parse.parametres } : defaut.parametres,
    };
  } catch {
    return creerDonneesInitiales();
  }
}

const ELEMENTS_NAVIGATION: {
  id: OngletNavigation;
  libelle: string;
  icone: typeof LayoutDashboard;
}[] = [
  { id: 'tableau_de_bord', libelle: 'Tableau de bord', icone: LayoutDashboard },
  { id: 'ventes', libelle: 'Ventes', icone: ShoppingBag },
  { id: 'produits', libelle: 'Produits', icone: Package },
  { id: 'inventaire', libelle: 'Inventaire', icone: Boxes },
  { id: 'achats', libelle: 'Achats', icone: ShoppingCart },
  { id: 'depenses', libelle: 'Dépenses', icone: CreditCard },
  { id: 'fournisseurs', libelle: 'Fournisseurs', icone: Truck },
  { id: 'clients', libelle: 'Clients', icone: Users },
  { id: 'tresorerie', libelle: 'Trésorerie', icone: ClipboardList },
  { id: 'rapports', libelle: 'Rapports', icone: BarChart3 },
  { id: 'parametres', libelle: 'Paramètres', icone: Settings },
];

export default function App() {
  const [etat, setEtat] = useState<EtatBoutique>(chargerEtatInitial);
  const [ongletActif, setOngletActif] = useState<OngletNavigation>('tableau_de_bord');
  const [sessionVerrouillee, setSessionVerrouillee] = useState(false);
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false);
  const [panneauNotifsOuvert, setPanneauNotifsOuvert] = useState(false);
  const [notificationsLuesIds, setNotificationsLuesIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [factureActive, setFactureActive] = useState<Vente | null>(null);
  const [produitAReapprovisionner, setProduitAReapprovisionner] = useState<string | null>(null);
  const [avatarErreur, setAvatarErreur] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
    } catch {
      // Ignorer les erreurs de quota éventuelles
    }
  }, [etat]);

  const ajouterToast = useCallback(
    (type: ToastMessage['type'], texte: string) => {
      const id = generateId('toast');
      setToasts((precedents) => [...precedents, { id, type, texte }]);
      setTimeout(() => {
        setToasts((precedents) => precedents.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const fermerToast = useCallback((id: string) => {
    setToasts((precedents) => precedents.filter((t) => t.id !== id));
  }, []);

  const notifications = useMemo<NotificationBoutique[]>(() => {
    const aujourdHui = todayISO();
    const liste: NotificationBoutique[] = [];

    const beneficeJour = etat.ventes
      .filter((v) => isSameDay(v.dateISO, aujourdHui))
      .reduce((s, v) => s + v.beneficeBrut, 0);

    const caMois = etat.ventes
      .filter((v) => isSameMonth(v.dateISO, aujourdHui))
      .reduce((s, v) => s + v.total, 0);

    for (const p of etat.produits) {
      if (p.stockActuel === 0) {
        const id = `rupture-${p.id}`;
        liste.push({
          id,
          type: 'alerte',
          titre: `Rupture de stock : ${p.nom}`,
          message: `Attention : votre stock est épuisé pour « ${p.nom} ».`,
          dateISO: aujourdHui,
          lue: notificationsLuesIds.includes(id),
        });
      } else if (p.stockActuel <= p.stockMinimum) {
        const id = `alerte-${p.id}-${p.stockActuel}`;
        liste.push({
          id,
          type: 'alerte',
          titre: `Stock faible : ${p.nom}`,
          message: `Attention : votre stock est bientôt épuisé (${formatNombre(
            p.stockActuel
          )} restant(s)).`,
          dateISO: aujourdHui,
          lue: notificationsLuesIds.includes(id),
        });
      }
    }

    liste.push({
      id: `benefice-jour-${aujourdHui}-${beneficeJour}`,
      type: 'succes',
      titre: 'Bénéfice du jour',
      message: `Votre bénéfice du jour est de ${formatFCFA(beneficeJour)}.`,
      dateISO: aujourdHui,
      lue: notificationsLuesIds.includes(`benefice-jour-${aujourdHui}-${beneficeJour}`),
    });

    liste.push({
      id: `ca-mois-${aujourdHui.slice(0, 7)}-${caMois}`,
      type: 'info',
      titre: 'Chiffre d’affaires mensuel',
      message: `Votre chiffre d’affaires du mois est de ${formatFCFA(caMois)}.`,
      dateISO: aujourdHui,
      lue: notificationsLuesIds.includes(`ca-mois-${aujourdHui.slice(0, 7)}-${caMois}`),
    });

    return liste;
  }, [etat.produits, etat.ventes, notificationsLuesIds]);

  const nbNotificationsNonLues = notifications.filter((n) => !n.lue).length;

  const toutMarquerCommeLu = () => {
    setNotificationsLuesIds(notifications.map((n) => n.id));
  };

  // Actions Produits
  const ajouterProduit = (produit: Produit): boolean => {
    const existe = etat.produits.some(
      (p) =>
        p.nom.trim().toLowerCase() === produit.nom.trim().toLowerCase() ||
        p.reference.trim().toLowerCase() === produit.reference.trim().toLowerCase()
    );
    if (existe) {
      ajouterToast('erreur', 'Ce produit existe déjà dans votre inventaire.');
      return false;
    }
    setEtat((prev) => ({
      ...prev,
      produits: [produit, ...prev.produits],
      mouvementsStock:
        produit.stockActuel > 0
          ? [
              {
                id: generateId('mvt'),
                produitId: produit.id,
                produitNom: produit.nom,
                type: 'entree',
                quantite: produit.stockActuel,
                stockAvant: 0,
                stockApres: produit.stockActuel,
                motif: 'Création du produit en inventaire',
                dateISO: todayISO(),
              },
              ...prev.mouvementsStock,
            ]
          : prev.mouvementsStock,
    }));
    ajouterToast('succes', 'Produit ajouté à votre inventaire avec succès.');
    return true;
  };

  const modifierProduit = (produitModifie: Produit) => {
    setEtat((prev) => ({
      ...prev,
      produits: prev.produits.map((p) =>
        p.id === produitModifie.id ? produitModifie : p
      ),
    }));
    ajouterToast('succes', 'Fiche produit mise à jour avec succès.');
  };

  const supprimerProduit = (id: string) => {
    setEtat((prev) => ({
      ...prev,
      produits: prev.produits.filter((p) => p.id !== id),
    }));
    ajouterToast('info', 'Produit retiré du catalogue.');
  };

  // Ajustement manuel de stock
  const ajusterStock = (
    produitId: string,
    type: 'entree' | 'sortie' | 'ajustement',
    quantite: number,
    motif: string
  ) => {
    const prod = etat.produits.find((p) => p.id === produitId);
    if (!prod) return;

    let nouveauStock = prod.stockActuel;
    if (type === 'entree') {
      nouveauStock = prod.stockActuel + quantite;
    } else if (type === 'sortie') {
      if (quantite > prod.stockActuel) {
        ajouterToast('erreur', 'Stock insuffisant pour ce produit.');
        return;
      }
      nouveauStock = prod.stockActuel - quantite;
    } else {
      nouveauStock = Math.max(0, quantite);
    }

    const mouvement: MouvementStock = {
      id: generateId('mvt'),
      produitId: prod.id,
      produitNom: prod.nom,
      type,
      quantite:
        type === 'ajustement' ? Math.abs(nouveauStock - prod.stockActuel) : quantite,
      stockAvant: prod.stockActuel,
      stockApres: nouveauStock,
      motif,
      dateISO: todayISO(),
    };

    setEtat((prev) => ({
      ...prev,
      produits: prev.produits.map((p) =>
        p.id === produitId
          ? { ...p, stockActuel: nouveauStock, dateMiseAJour: todayISO() }
          : p
      ),
      mouvementsStock: [mouvement, ...prev.mouvementsStock],
    }));

    ajouterToast('succes', 'Niveau de stock mis à jour avec succès.');
    if (nouveauStock <= prod.stockMinimum) {
      ajouterToast(
        'avertissement',
        `Attention : votre stock est bientôt épuisé (${prod.nom}).`
      );
    }
  };

  // Enregistrement d'une vente
  const enregistrerVente = (donnees: {
    clientId: string;
    clientNom: string;
    lignes: LigneVente[];
    remise: number;
    modePaiement: ModePaiement;
    note?: string;
  }): Vente | null => {
    for (const ligne of donnees.lignes) {
      const prod = etat.produits.find((p) => p.id === ligne.produitId);
      if (!prod || ligne.quantite > prod.stockActuel) {
        ajouterToast('erreur', 'Stock insuffisant pour ce produit.');
        return null;
      }
    }

    const sousTotal = donnees.lignes.reduce((s, l) => s + l.sousTotal, 0);
    const total = Math.max(0, sousTotal - donnees.remise);
    const coutTotal = donnees.lignes.reduce(
      (s, l) => s + l.prixAchatUnitaire * l.quantite,
      0
    );
    const beneficeBrut = total - coutTotal;
    const numeroFacture = `FAC-${new Date().getFullYear()}-${String(
      etat.ventes.length + 101
    ).padStart(4, '0')}`;
    const dateISO = todayISO();

    const nouvelleVente: Vente = {
      id: generateId('vnt'),
      numeroFacture,
      dateISO,
      clientId: donnees.clientId,
      clientNom: donnees.clientNom,
      lignes: donnees.lignes,
      sousTotal,
      remise: donnees.remise,
      total,
      coutTotal,
      beneficeBrut,
      modePaiement: donnees.modePaiement,
      statut: 'Payée',
      note: donnees.note,
    };

    const nouveauxMouvements: MouvementStock[] = [];
    const produitsEnAlerteApresVente: string[] = [];

    const produitsMisAJour = etat.produits.map((prod) => {
      const ligne = donnees.lignes.find((l) => l.produitId === prod.id);
      if (!ligne) return prod;
      const stockApres = Math.max(0, prod.stockActuel - ligne.quantite);
      nouveauxMouvements.push({
        id: generateId('mvt'),
        produitId: prod.id,
        produitNom: prod.nom,
        type: 'sortie',
        quantite: ligne.quantite,
        stockAvant: prod.stockActuel,
        stockApres,
        motif: `Vente ${numeroFacture}`,
        dateISO,
      });
      if (stockApres <= prod.stockMinimum) {
        produitsEnAlerteApresVente.push(prod.nom);
      }
      return {
        ...prod,
        stockActuel: stockApres,
        dateMiseAJour: dateISO,
      };
    });

    setEtat((prev) => ({
      ...prev,
      produits: produitsMisAJour,
      ventes: [nouvelleVente, ...prev.ventes],
      mouvementsStock: [...nouveauxMouvements, ...prev.mouvementsStock],
    }));

    ajouterToast('succes', 'Vente enregistrée avec succès.');
    if (produitsEnAlerteApresVente.length > 0) {
      ajouterToast(
        'avertissement',
        `Attention : votre stock est bientôt épuisé (${produitsEnAlerteApresVente.join(', ')}).`
      );
    }

    return nouvelleVente;
  };

  // Achats fournisseurs
  const ajouterAchat = (donnees: {
    fournisseurId: string;
    produitId: string;
    quantite: number;
    prixAchatUnitaire: number;
    statut: 'Reçu' | 'Commandé';
    dateISO: string;
    note?: string;
  }) => {
    const prod = etat.produits.find((p) => p.id === donnees.produitId);
    const frn = etat.fournisseurs.find((f) => f.id === donnees.fournisseurId);
    if (!prod || !frn) return;

    const numeroBon = `BON-${new Date().getFullYear()}-${String(
      etat.achats.length + 41
    ).padStart(4, '0')}`;

    const nouvelAchat: Achat = {
      id: generateId('ach'),
      numeroBon,
      dateISO: donnees.dateISO,
      fournisseurId: frn.id,
      fournisseurNom: frn.nom,
      produitId: prod.id,
      produitNom: prod.nom,
      quantite: donnees.quantite,
      prixAchatUnitaire: donnees.prixAchatUnitaire,
      total: donnees.quantite * donnees.prixAchatUnitaire,
      statut: donnees.statut,
      note: donnees.note,
    };

    setEtat((prev) => {
      const produitsMaj =
        donnees.statut === 'Reçu'
          ? prev.produits.map((p) =>
              p.id === prod.id
                ? {
                    ...p,
                    stockActuel: p.stockActuel + donnees.quantite,
                    prixAchat: donnees.prixAchatUnitaire,
                    dateMiseAJour: donnees.dateISO,
                  }
                : p
            )
          : prev.produits;

      const mouvementsMaj =
        donnees.statut === 'Reçu'
          ? [
              {
                id: generateId('mvt'),
                produitId: prod.id,
                produitNom: prod.nom,
                type: 'entree' as const,
                quantite: donnees.quantite,
                stockAvant: prod.stockActuel,
                stockApres: prod.stockActuel + donnees.quantite,
                motif: `Réception achat ${numeroBon}`,
                dateISO: donnees.dateISO,
              },
              ...prev.mouvementsStock,
            ]
          : prev.mouvementsStock;

      return {
        ...prev,
        achats: [nouvelAchat, ...prev.achats],
        produits: produitsMaj,
        mouvementsStock: mouvementsMaj,
      };
    });

    ajouterToast(
      'succes',
      donnees.statut === 'Reçu'
        ? 'Achat enregistré et stock réapprovisionné avec succès.'
        : 'Commande fournisseur enregistrée avec succès.'
    );
  };

  const marquerAchatRecu = (achatId: string) => {
    const achat = etat.achats.find((a) => a.id === achatId);
    if (!achat || achat.statut === 'Reçu') return;

    const prod = etat.produits.find((p) => p.id === achat.produitId);
    const dateReception = todayISO();

    setEtat((prev) => ({
      ...prev,
      achats: prev.achats.map((a) =>
        a.id === achatId ? { ...a, statut: 'Reçu' } : a
      ),
      produits: prev.produits.map((p) =>
        p.id === achat.produitId
          ? {
              ...p,
              stockActuel: p.stockActuel + achat.quantite,
              prixAchat: achat.prixAchatUnitaire,
              dateMiseAJour: dateReception,
            }
          : p
      ),
      mouvementsStock: prod
        ? [
            {
              id: generateId('mvt'),
              produitId: prod.id,
              produitNom: prod.nom,
              type: 'entree',
              quantite: achat.quantite,
              stockAvant: prod.stockActuel,
              stockApres: prod.stockActuel + achat.quantite,
              motif: `Réception achat ${achat.numeroBon}`,
              dateISO: dateReception,
            },
            ...prev.mouvementsStock,
          ]
        : prev.mouvementsStock,
    }));

    ajouterToast('succes', 'Livraison réceptionnée : le stock a été mis à jour.');
  };

  // Dépenses
  const ajouterDepense = (dep: Omit<Depense, 'id'>) => {
    const nouvelle: Depense = { ...dep, id: generateId('dep') };
    setEtat((prev) => ({ ...prev, depenses: [nouvelle, ...prev.depenses] }));
    ajouterToast('succes', 'Dépense enregistrée avec succès.');
  };

  const supprimerDepense = (id: string) => {
    setEtat((prev) => ({
      ...prev,
      depenses: prev.depenses.filter((d) => d.id !== id),
    }));
    ajouterToast('info', 'Dépense supprimée.');
  };

  // Fournisseurs
  const ajouterFournisseur = (f: Fournisseur) => {
    setEtat((prev) => ({ ...prev, fournisseurs: [f, ...prev.fournisseurs] }));
    ajouterToast('succes', 'Fournisseur ajouté avec succès.');
  };

  const modifierFournisseur = (f: Fournisseur) => {
    setEtat((prev) => ({
      ...prev,
      fournisseurs: prev.fournisseurs.map((item) => (item.id === f.id ? f : item)),
    }));
    ajouterToast('succes', 'Fiche fournisseur mise à jour.');
  };

  const supprimerFournisseur = (id: string) => {
    setEtat((prev) => ({
      ...prev,
      fournisseurs: prev.fournisseurs.filter((f) => f.id !== id),
    }));
    ajouterToast('info', 'Fournisseur supprimé.');
  };

  // Clients
  const ajouterClient = (c: Client) => {
    setEtat((prev) => ({ ...prev, clients: [c, ...prev.clients] }));
    ajouterToast('succes', 'Client ajouté avec succès.');
  };

  const modifierClient = (c: Client) => {
    setEtat((prev) => ({
      ...prev,
      clients: prev.clients.map((item) => (item.id === c.id ? c : item)),
    }));
    ajouterToast('succes', 'Fiche client mise à jour.');
  };

  const supprimerClient = (id: string) => {
    setEtat((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
    ajouterToast('info', 'Client retiré du fichier.');
  };

  // Paramètres & Synchronisation
  const sauvegarderParametres = (parametres: ParametresBoutique) => {
    setEtat((prev) => ({ ...prev, parametres }));
    ajouterToast('succes', 'Paramètres de la boutique enregistrés avec succès.');
  };

  const synchroniserDonnees = () => {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
      ajouterToast('succes', 'Les données ont été synchronisées avec succès.');
    } catch {
      ajouterToast('erreur', 'Impossible de synchroniser les données localement.');
    }
  };

  const exporterSauvegarde = () => {
    const contenu = JSON.stringify(etat, null, 2);
    const blob = new Blob([contenu], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = `sauvegarde-inventario-boutique-${todayISO()}.json`;
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    URL.revokeObjectURL(url);
    ajouterToast('succes', 'Sauvegarde téléchargée avec succès.');
  };

  const importerSauvegarde = (contenuJson: string) => {
    try {
      const parse = JSON.parse(contenuJson) as EtatBoutique;
      if (!Array.isArray(parse.produits) || !Array.isArray(parse.ventes)) {
        ajouterToast('erreur', 'Le fichier sélectionné n’est pas une sauvegarde valide.');
        return;
      }
      setEtat(parse);
      ajouterToast('succes', 'Les données ont été synchronisées avec succès.');
    } catch {
      ajouterToast('erreur', 'Erreur lors de la lecture du fichier de sauvegarde.');
    }
  };

  const reinitialiserDonnees = () => {
    const initial = creerDonneesInitiales();
    setEtat(initial);
    ajouterToast('info', 'Toutes les données et tous les montants ont été remis à zéro.');
  };

  const naviguerVers = (onglet: OngletNavigation) => {
    setOngletActif(onglet);
    setMenuMobileOuvert(false);
    setPanneauNotifsOuvert(false);
  };

  const titrePageActive =
    ELEMENTS_NAVIGATION.find((e) => e.id === ongletActif)?.libelle ?? 'Tableau de bord';

  if (sessionVerrouillee) {
    return (
      <>
        <PageConnexion
          parametres={etat.parametres}
          onConnexionReussie={() => {
            setSessionVerrouillee(false);
            ajouterToast('succes', 'Session ouverte avec succès.');
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={fermerToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Fond sombre mobile pour le tiroir */}
      {menuMobileOuvert && (
        <div
          onClick={() => setMenuMobileOuvert(false)}
          className="no-print fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Barre latérale de navigation */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-150 lg:static lg:translate-x-0 ${
          menuMobileOuvert ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => naviguerVers('tableau_de_bord')}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            INVENTARIO BOUTIQUE
          </button>
          <button
            type="button"
            onClick={() => setMenuMobileOuvert(false)}
            aria-label="Fermer le menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ELEMENTS_NAVIGATION.map((item) => {
            const Icone = item.icone;
            const actif = ongletActif === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => naviguerVers(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  actif
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icone
                  className={`h-4 w-4 shrink-0 ${
                    actif ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span>{item.libelle}</span>
              </button>
            );
          })}
        </nav>

        {/* Profil gérant et verrouillage de session */}
        <div className="border-t border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              {!avatarErreur ? (
                <img
                  src="/src/assets/images/avatar_gerante_boutique_1796216908794.jpg"
                  alt={etat.parametres.gerantNom}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarErreur(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-700">
                  {etat.parametres.gerantNom.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {etat.parametres.gerantNom}
              </p>
              <p className="truncate text-xs text-slate-500">{etat.parametres.gerantRole}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSessionVerrouillee(true)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Verrouiller la session</span>
          </button>
        </div>
      </aside>

      {/* Colonne principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* En-tête supérieur */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuMobileOuvert(true)}
              aria-label="Ouvrir le menu de navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-semibold text-slate-900 truncate">
                {titrePageActive}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block truncate">
                {etat.parametres.nomBoutique} · {formatDateFr(todayISO())}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={synchroniserDonnees}
              title="Synchroniser les données"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Synchroniser</span>
            </button>

            {/* Bouton Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setPanneauNotifsOuvert(!panneauNotifsOuvert)}
                aria-label="Notifications"
                className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <Bell className="h-4 w-4 text-slate-600" />
                <span className="hidden md:inline">Notifications</span>
                {nbNotificationsNonLues > 0 && (
                  <span className="font-mono-tabular font-semibold text-amber-700">
                    ({formatNombre(nbNotificationsNonLues)})
                  </span>
                )}
              </button>

              {panneauNotifsOuvert && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-4 shadow-lg z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Notifications
                    </h3>
                    <button
                      type="button"
                      onClick={toutMarquerCommeLu}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Tout marquer comme lu
                    </button>
                  </div>
                  <div className="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`py-3 ${notif.lue ? 'opacity-65' : ''}`}
                      >
                        <p
                          className={`text-xs font-semibold ${
                            notif.type === 'alerte'
                              ? 'text-amber-700'
                              : notif.type === 'succes'
                              ? 'text-emerald-700'
                              : 'text-slate-800'
                          }`}
                        >
                          {notif.titre}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {notif.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => naviguerVers('ventes')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Nouvelle vente</span>
            </button>
          </div>
        </header>

        {/* Contenu principal */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {ongletActif === 'tableau_de_bord' && (
            <TableauDeBord
              produits={etat.produits}
              ventes={etat.ventes}
              depenses={etat.depenses}
              onNaviguer={naviguerVers}
              onVoirFacture={(v) => setFactureActive(v)}
              onReapprovisionner={(produitId) => {
                setProduitAReapprovisionner(produitId);
                naviguerVers('achats');
              }}
            />
          )}

          {ongletActif === 'produits' && (
            <ProduitsView
              produits={etat.produits}
              fournisseurs={etat.fournisseurs}
              seuilParDefaut={etat.parametres.seuilAlerteParDefaut}
              onAjouterProduit={ajouterProduit}
              onModifierProduit={modifierProduit}
              onSupprimerProduit={supprimerProduit}
              onNotif={ajouterToast}
            />
          )}

          {ongletActif === 'inventaire' && (
            <InventaireView
              produits={etat.produits}
              mouvements={etat.mouvementsStock}
              onAjusterStock={ajusterStock}
            />
          )}

          {ongletActif === 'ventes' && (
            <VentesView
              produits={etat.produits}
              clients={etat.clients}
              ventes={etat.ventes}
              onEnregistrerVente={enregistrerVente}
              onVoirFacture={(v) => setFactureActive(v)}
              onNotif={ajouterToast}
            />
          )}

          {ongletActif === 'achats' && (
            <AchatsView
              achats={etat.achats}
              produits={etat.produits}
              fournisseurs={etat.fournisseurs}
              produitPreselectionneId={produitAReapprovisionner}
              onEffacerPreselection={() => setProduitAReapprovisionner(null)}
              onAjouterAchat={ajouterAchat}
              onMarquerRecu={marquerAchatRecu}
            />
          )}

          {ongletActif === 'depenses' && (
            <DepensesView
              depenses={etat.depenses}
              onAjouterDepense={ajouterDepense}
              onSupprimerDepense={supprimerDepense}
            />
          )}

          {ongletActif === 'fournisseurs' && (
            <FournisseursView
              fournisseurs={etat.fournisseurs}
              produits={etat.produits}
              achats={etat.achats}
              onAjouterFournisseur={ajouterFournisseur}
              onModifierFournisseur={modifierFournisseur}
              onSupprimerFournisseur={supprimerFournisseur}
            />
          )}

          {ongletActif === 'clients' && (
            <ClientsView
              clients={etat.clients}
              ventes={etat.ventes}
              onAjouterClient={ajouterClient}
              onModifierClient={modifierClient}
              onSupprimerClient={supprimerClient}
            />
          )}

          {ongletActif === 'tresorerie' && (
            <TresorerieView
              ventes={etat.ventes}
              achats={etat.achats}
              depenses={etat.depenses}
            />
          )}

          {ongletActif === 'rapports' && (
            <RapportsView
              ventes={etat.ventes}
              achats={etat.achats}
              depenses={etat.depenses}
              produits={etat.produits}
              parametres={etat.parametres}
            />
          )}

          {ongletActif === 'parametres' && (
            <ParametresView
              parametres={etat.parametres}
              onSauvegarderParametres={sauvegarderParametres}
              onSynchroniser={synchroniserDonnees}
              onExporterSauvegarde={exporterSauvegarde}
              onImporterSauvegarde={importerSauvegarde}
              onReinitialiserDonnees={reinitialiserDonnees}
            />
          )}
        </main>
      </div>

      <FactureModal
        vente={factureActive}
        parametres={etat.parametres}
        onFermer={() => setFactureActive(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={fermerToast} />
    </div>
  );
}
