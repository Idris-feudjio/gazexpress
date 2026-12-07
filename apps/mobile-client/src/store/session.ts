import type { FormatKg, ModePaiement, Operateur, TypeOperation } from '@gazexpress/shared-types';
import { create } from 'zustand';
import type { Utilisateur } from '../data/types';

/** Session (fictive tant que l'authentification OTP n'est pas branchée). */
interface SessionState {
  utilisateur: Utilisateur | null;
  connecter: (u: Utilisateur) => void;
  deconnecter: () => void;
}

export const useSession = create<SessionState>((set) => ({
  utilisateur: null,
  connecter: (utilisateur) => set({ utilisateur }),
  deconnecter: () => set({ utilisateur: null }),
}));

/** Commande en cours de préparation (marque → format → récap). */
interface PanierState {
  marqueId: string | null;
  format: FormatKg | null;
  typeOperation: TypeOperation | null;
  modePaiement: ModePaiement | null;
  operateur: Operateur | null;
  livreurPrioritaire: boolean;
  choisirProduit: (marqueId: string, format: FormatKg, typeOperation: TypeOperation) => void;
  choisirPaiement: (mode: ModePaiement, operateur: Operateur | null) => void;
  basculerLivreurPrioritaire: () => void;
  vider: () => void;
}

const vide = {
  marqueId: null,
  format: null,
  typeOperation: null,
  modePaiement: null,
  operateur: null,
  livreurPrioritaire: true,
};

export const usePanier = create<PanierState>((set) => ({
  ...vide,
  choisirProduit: (marqueId, format, typeOperation) =>
    set({ marqueId, format, typeOperation, modePaiement: null, operateur: null }),
  choisirPaiement: (modePaiement, operateur) => set({ modePaiement, operateur }),
  basculerLivreurPrioritaire: () => set((s) => ({ livreurPrioritaire: !s.livreurPrioritaire })),
  vider: () => set(vide),
}));
