import {
  Achat,
  Client,
  Depense,
  Fournisseur,
  MouvementStock,
  ParametresBoutique,
  Produit,
  Vente,
} from '../types/boutique';

export interface EtatBoutique {
  produits: Produit[];
  mouvementsStock: MouvementStock[];
  ventes: Vente[];
  achats: Achat[];
  depenses: Depense[];
  fournisseurs: Fournisseur[];
  clients: Client[];
  parametres: ParametresBoutique;
}

export function creerDonneesInitiales(): EtatBoutique {
  const parametres: ParametresBoutique = {
    nomBoutique: 'Ma Boutique',
    slogan: 'Gestion commerciale et inventaire',
    adresse: '',
    telephone: '',
    email: '',
    rccm: '',
    nif: '',
    tvaPourcent: 0,
    seuilAlerteParDefaut: 5,
    gerantNom: 'Administrateur',
    gerantRole: 'Gérant principal',
    codePin: '1234',
  };

  return {
    produits: [],
    mouvementsStock: [],
    ventes: [],
    achats: [],
    depenses: [],
    fournisseurs: [],
    clients: [],
    parametres,
  };
}
