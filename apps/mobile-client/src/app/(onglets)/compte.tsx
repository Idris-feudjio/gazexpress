import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Avatar, BoutonSecondaire, Carte, Ecran } from '../../components/ui';
import { useAdresses } from '../../data/hooks';
import { telephoneLisible } from '../../lib/format';
import { usePanier, useSession } from '../../store/session';
import { couleurs, typo } from '../../theme';

export default function Compte() {
  const utilisateur = useSession((s) => s.utilisateur);
  const deconnecter = useSession((s) => s.deconnecter);
  const vider = usePanier((s) => s.vider);
  const { data: adresses } = useAdresses();

  return (
    <Ecran>
      <Text style={typo.titreEcran}>Compte</Text>
      <Carte style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar initiales={(utilisateur?.prenom ?? '?').slice(0, 2).toUpperCase()} fond={couleurs.primary} />
        <View style={{ gap: 2 }}>
          <Text style={typo.titreCarte}>{utilisateur?.prenom}</Text>
          <Text style={typo.aide}>+237 {utilisateur ? telephoneLisible(utilisateur.telephone) : ''}</Text>
        </View>
      </Carte>

      <Text style={typo.titreCarte}>Adresses</Text>
      {adresses?.map((a) => (
        <Carte key={a.id} style={{ flexDirection: 'row', gap: 12 }}>
          <Ionicons name="location-outline" size={22} color={couleurs.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={typo.corpsFort}>{a.libelle}</Text>
            <Text style={typo.aide}>
              {a.rue}, {a.quartier}, {a.ville}
            </Text>
            <Text style={typo.legende}>Repère : {a.repereVisuel}</Text>
          </View>
        </Carte>
      ))}

      <BoutonSecondaire
        libelle="Se déconnecter"
        onPress={() => {
          vider();
          deconnecter();
          router.replace('/connexion');
        }}
      />
      <Text style={[typo.legende, { textAlign: 'center' }]}>Version de démonstration · données fictives</Text>
    </Ecran>
  );
}
