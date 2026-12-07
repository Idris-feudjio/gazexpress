import { STATUTS_FINAUX, StatutCommande } from '@gazexpress/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './index';
import type { Notation, NouvelleCommande } from './types';

export const cles = {
  profil: ['profil'] as const,
  adresses: ['adresses'] as const,
  marques: ['marques'] as const,
  marque: (id: string) => ['marques', id] as const,
  favori: (adresseId: string) => ['favori', adresseId] as const,
  derniere: ['commandes', 'derniere'] as const,
  commandes: ['commandes'] as const,
  commande: (id: string) => ['commandes', id] as const,
};

export const useProfil = () => useQuery({ queryKey: cles.profil, queryFn: api.getProfil });
export const useAdresses = () => useQuery({ queryKey: cles.adresses, queryFn: api.getAdresses });
export const useMarques = () => useQuery({ queryKey: cles.marques, queryFn: api.getMarques });
export const useMarque = (id: string) =>
  useQuery({ queryKey: cles.marque(id), queryFn: () => api.getMarque(id) });
export const useLivreurFavori = (adresseId: string | undefined) =>
  useQuery({
    queryKey: cles.favori(adresseId ?? ''),
    queryFn: () => api.getLivreurFavori(adresseId!),
    enabled: !!adresseId,
  });
export const useDerniereCommande = () =>
  useQuery({ queryKey: cles.derniere, queryFn: api.getDerniereCommande });
export const useCommandes = () => useQuery({ queryKey: cles.commandes, queryFn: api.getCommandes });

/** Suivi en direct : rafraîchit toutes les 2 s tant que la commande n'est pas terminée. */
export const useCommande = (id: string) =>
  useQuery({
    queryKey: cles.commande(id),
    queryFn: () => api.getCommande(id),
    refetchInterval: (q) => {
      const statut = q.state.data?.statut;
      if (!statut) return 2_000;
      const terminee = STATUTS_FINAUX.includes(statut) || statut === StatutCommande.LIVREE_EN_ATTENTE_RETOUR;
      return terminee ? false : 2_000;
    },
  });

export function useCreerCommande() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (n: NouvelleCommande) => api.creerCommande(n),
    onSuccess: (c) => {
      qc.setQueryData(cles.commande(c.id), c);
      qc.invalidateQueries({ queryKey: cles.commandes });
    },
  });
}

export function useValiderReception(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.validerReception(id),
    onSuccess: (c) => qc.setQueryData(cles.commande(id), c),
  });
}

export function useRefuserBouteille(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (motif: string) => api.refuserBouteille(id, motif),
    onSuccess: (c) => qc.setQueryData(cles.commande(id), c),
  });
}

export function useNoterCommande(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (n: Notation) => api.noterCommande(id, n),
    onSuccess: () => qc.invalidateQueries({ queryKey: cles.commandes }),
  });
}
