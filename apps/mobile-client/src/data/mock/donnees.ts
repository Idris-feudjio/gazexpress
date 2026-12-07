import { TARIFS_DEFAUT } from '@gazexpress/business-rules';
import type { Adresse, LivreurResume, Marque, OffreFormat, Utilisateur } from '../types';

/**
 * Données fictives pour développer les écrans sans backend.
 * Prix du gaz : tarifs homologués (12,5 kg = 6 500 FCFA, 6 kg = 3 500 FCFA).
 * Consigne 12,5 kg : tarif courant (17 660 FCFA). Le reste est un exemple.
 */

const f6: OffreFormat = { format: 6, prixGaz: TARIFS_DEFAUT.prixGaz6Kg, consigne: null, usage: 'Petit foyer, étudiant' };
const f12: OffreFormat = {
  format: 12.5,
  prixGaz: TARIFS_DEFAUT.prixGaz12_5Kg,
  consigne: TARIFS_DEFAUT.consigne12_5Kg,
  usage: 'Famille · le plus commandé',
};
const f35: OffreFormat = { format: 35, prixGaz: null, consigne: null, usage: 'Restaurant, professionnel' };

export const MARQUES: Marque[] = [
  { id: 'tradex', nom: 'Tradex', image: require('../../../assets/bouteilles/tradex.png'), enStock: true, formats: [f6, f12, f35] },
  { id: 'totalenergies', nom: 'TotalEnergies', image: require('../../../assets/bouteilles/total.png'), enStock: true, formats: [f6, f12, f35] },
  { id: 'bocom', nom: 'Bocom', image: require('../../../assets/bouteilles/bocom.png'), enStock: true, formats: [f6, f12] },
  { id: 'mrs', nom: 'MRS', image: require('../../../assets/bouteilles/mrs.jpg'), imageEnCadre: true, enStock: true, formats: [f6, f12] },
  { id: 'ola', nom: 'Ola Energy', image: require('../../../assets/bouteilles/ola.png'), enStock: false, formats: [f12] },
  { id: 'sctm', nom: 'SCTM', image: null, enStock: true, formats: [f12] },
];

/** Marques affichées directement sur l'accueil ; les autres sont dans « Autres marques ». */
export const MARQUES_ACCUEIL = ['tradex', 'totalenergies', 'bocom', 'mrs', 'ola'];

export const UTILISATEUR: Utilisateur = { id: 'u-awa', prenom: 'Awa', telephone: '+237690123412' };

export const ADRESSES: Adresse[] = [
  {
    id: '7f6b8c1e-3a2d-4c5b-9e8f-1a2b3c4d5e6f',
    libelle: 'Maison',
    rue: 'rue des Écoles',
    quartier: 'Bonamoussadi',
    ville: 'Douala',
    repereVisuel: 'Portail noir après la pharmacie',
    position: { lat: 4.0889, lng: 9.7414 },
  },
];

export const LIVREURS: LivreurResume[] = [
  { id: 'l-jean', prenom: 'Jean M.', initiales: 'JM', note: 4.9, vehicule: 'Moto', libre: true, distanceKm: 1.2 },
  { id: 'l-samuel', prenom: 'Samuel E.', initiales: 'SE', note: 4.7, vehicule: 'Moto', libre: true, distanceKm: 2.4 },
];

export const FAVORI_PAR_ADRESSE: Record<string, string> = {
  [ADRESSES[0]!.id]: 'l-jean',
};

/** Code accepté par la connexion fictive. */
export const CODE_OTP_DEMO = '123456';
