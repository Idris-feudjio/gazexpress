import Ionicons from '@expo/vector-icons/Ionicons';
import { STATUTS_FINAUX, StatutCommande as S } from '@gazexpress/shared-types';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { LogoPaiement } from '../../components/LogoPaiement';
import { Carte, Chargement, Ecran, Pastille } from '../../components/ui';
import { useCommandes } from '../../data/hooks';
import { dateCourte, fcfa, formatKg, LIBELLE_STATUT } from '../../lib/format';
import { couleurs, typo } from '../../theme';

export default function Commandes() {
  const { data: commandes, isLoading } = useCommandes();

  return (
    <Ecran>
      <Text style={typo.titreEcran}>Mes commandes</Text>
      {isLoading || !commandes ? (
        <Chargement />
      ) : commandes.length === 0 ? (
        <Text style={typo.aide}>Aucune commande pour l’instant.</Text>
      ) : (
        commandes.map((c) => {
          const active = !STATUTS_FINAUX.includes(c.statut);
          const variante = active ? 'braise' : c.statut === S.ANNULEE || c.statut === S.CLOTUREE_SANS_VENTE ? 'neutre' : 'succes';
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              disabled={!active && c.statut !== S.ECHEC_LIVRAISON}
              onPress={() => router.push({ pathname: '/commande/[id]/suivi', params: { id: c.id } })}
            >
              <Carte style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <LogoPaiement mode={c.paiement.mode} operateur={c.paiement.operateur} taille={36} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={typo.titreCarte}>
                    {c.marque} {formatKg(c.format)}
                  </Text>
                  <Text style={typo.legende}>
                    {dateCourte(c.creeLe)} · {c.id} · {fcfa(c.total)}
                  </Text>
                  <Pastille texte={LIBELLE_STATUT[c.statut]} variante={variante} />
                </View>
                {active ? <Ionicons name="chevron-forward" size={18} color={couleurs.inkMuted} /> : null}
              </Carte>
            </Pressable>
          );
        })
      )}
    </Ecran>
  );
}
