import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BoutonRetour, Carte, Chargement, Ecran, Pastille } from '../components/ui';
import { useMarques } from '../data/hooks';
import { MARQUES_ACCUEIL } from '../data/mock/donnees';
import { formatKg } from '../lib/format';
import { couleurs, typo } from '../theme';

export default function AutresMarques() {
  const { data: marques } = useMarques();
  const autres = marques?.filter((m) => !MARQUES_ACCUEIL.includes(m.id));
  return (
    <Ecran>
      <BoutonRetour />
      <Text style={typo.titreEcran}>Autres marques</Text>
      <Text style={typo.aide}>Marques disponibles dans certains dépôts de votre zone.</Text>
      {!autres ? (
        <Chargement />
      ) : (
        autres.map((m) => (
          <Pressable key={m.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/marque/[id]', params: { id: m.id } })}>
            <Carte style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={typo.titreCarte}>{m.nom}</Text>
                <Text style={typo.legende}>{m.formats.map((f) => formatKg(f.format)).join(' · ')}</Text>
              </View>
              <Pastille texte={m.enStock ? 'En stock' : 'Épuisé'} variante={m.enStock ? 'succes' : 'neutre'} />
              <Ionicons name="chevron-forward" size={18} color={couleurs.inkMuted} />
            </Carte>
          </Pressable>
        ))
      )}
    </Ecran>
  );
}
