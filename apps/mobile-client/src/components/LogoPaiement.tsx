import Ionicons from '@expo/vector-icons/Ionicons';
import type { ModePaiement, Operateur } from '@gazexpress/shared-types';
import { Image } from 'expo-image';
import { View } from 'react-native';
import { couleurs } from '../theme';

const LOGOS = {
  ORANGE_MONEY: require('../../assets/paiement/orange-money.png'),
  MTN_MOMO: require('../../assets/paiement/mtn-momo.png'),
} as const;

export function LogoPaiement({ mode, operateur, taille = 40 }: { mode: ModePaiement; operateur?: Operateur | null; taille?: number }) {
  if (mode === 'ESPECES' || !operateur) {
    return (
      <View style={{ width: taille, height: taille, borderRadius: 10, backgroundColor: couleurs.successSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="cash-outline" size={taille * 0.55} color={couleurs.success} />
      </View>
    );
  }
  return <Image source={LOGOS[operateur]} style={{ width: taille, height: taille, borderRadius: 10 }} contentFit="cover" accessibilityIgnoresInvertColors />;
}
