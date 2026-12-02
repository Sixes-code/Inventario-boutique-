export type OngletNavigation =
  | 'tableau_de_bord'
  | 'produits'
  | 'inventaire'
  | 'ventes'
  | 'achats'
  | 'depenses'
  | 'fournisseurs'
  | 'clients'
  | 'tresorerie'
  | 'rapports'
  | 'parametres';

export type ModePaiement = 'Espèces' | 'Mobile Money' | 'Carte bancaire' | 'Virement';

export type CategorieDepense =
  | 'Loyer'
  | 'Électricité et eau'
  | 'Salaires'
  | 'Transport'
  | 'Marketing'
  | 'Fournitures'
  | 'Autres';

export interface Produit {
  id: string;
  reference: string;
  nom: string;
  categorie: string;
  prixAchat: number;
  prixVente: number;
  stockActuel: number;
  stockMinimum: number;
  unite: string;
  fournisseurId: string;
  dateMiseAJour: string;
}

export interface MouvementStock {
  id: string;
  produitId: string;
  produitNom: string;
  type: 'entree' | 'sortie' | 'ajustement';
  quantite: number;
  stockAvant: number;
  stockApres: number;
  motif: string;
  dateISO: string;
}

export interface LigneVente {
  produitId: string;
  reference: string;
  nom: string;
  quantite: number;
  prixUnitaire: number;
  prixAchatUnitaire: number;
  sousTotal: number;
}

export interface Vente {
  id: string;
  numeroFacture: string;
  dateISO: string;
  clientId: string;
  clientNom: string;
  lignes: LigneVente[];
  sousTotal: number;
  remise: number;
  total: number;
  coutTotal: number;
  beneficeBrut: number;
  modePaiement: ModePaiement;
  statut: 'Payée' | 'En attente';
  note?: string;
}

export interface Achat {
  id: string;
  numeroBon: string;
  dateISO: string;
  fournisseurId: string;
  fournisseurNom: string;
  produitId: string;
  produitNom: string;
  quantite: number;
  prixAchatUnitaire: number;
  total: number;
  statut: 'Reçu' | 'Commandé';
  note?: string;
}

export interface Depense {
  id: string;
  dateISO: string;
  libelle: string;
  categorie: CategorieDepense;
  montant: number;
  modePaiement: ModePaiement;
  note?: string;
}

export interface Fournisseur {
  id: string;
  nom: string;
  contact: string;
  telephone: string;
  email: string;
  ville: string;
  adresse: string;
  delaiLivraison: string;
}

export interface Client {
  id: string;
  nom: string;
  telephone: string;
  email: string;
  adresse: string;
  dateInscriptionISO: string;
}

export interface ParametresBoutique {
  nomBoutique: string;
  slogan: string;
  adresse: string;
  telephone: string;
  email: string;
  rccm: string;
  nif: string;
  tvaPourcent: number;
  seuilAlerteParDefaut: number;
  gerantNom: string;
  gerantRole: string;
  codePin: string;
}

export interface NotificationBoutique {
  id: string;
  type: 'alerte' | 'succes' | 'info';
  titre: string;
  message: string;
  dateISO: string;
  lue: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'succes' | 'erreur' | 'avertissement' | 'info';
  texte: string;
}
