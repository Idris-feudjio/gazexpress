import { TARIFS_DEFAUT, totalCommande } from '@gazexpress/business-rules';
import { couleurs, polices, rayons, toucheMin } from '@gazexpress/design-tokens';
import { TypeOperation } from '@gazexpress/shared-types';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MARQUES = ['Tradex', 'TotalEnergies', 'Bocom', 'MRS', 'Ola Energy', 'Autres marques'];

const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

/** Écran d'accueil provisoire : la maquette « 02 · Accueil » sera implémentée à partir d'ici. */
export default function Accueil() {
  const total = totalCommande({
    prixGaz: TARIFS_DEFAUT.prixGaz12_5Kg,
    fraisLivraison: TARIFS_DEFAUT.fraisLivraison,
    consigne: TARIFS_DEFAUT.consigne12_5Kg,
    type: TypeOperation.ECHANGE,
  });

  return (
    <SafeAreaView style={styles.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.entete}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} contentFit="contain" />
          <Text style={styles.marqueApp}>
            Gaz<Text style={{ color: couleurs.primary }}>Express</Text>
          </Text>
        </View>

        <Text style={styles.titre}>Choisissez votre marque</Text>
        <View style={styles.grille}>
          {MARQUES.map((m) => (
            <Pressable key={m} style={styles.carte} accessibilityRole="button">
              <Text style={styles.nomMarque}>{m}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.note}>Exemple : échange 12,5 kg livré = {fcfa(total)}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: couleurs.background },
  contenu: { padding: 20, gap: 20 },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 18, height: 33 },
  marqueApp: { fontFamily: polices.titre.extrabold, fontSize: 20, color: couleurs.ink, letterSpacing: -0.6 },
  titre: { fontFamily: polices.titre.bold, fontSize: 22, color: couleurs.ink, letterSpacing: -0.44 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  carte: {
    width: '47%',
    minHeight: toucheMin * 2,
    padding: 14,
    borderRadius: rayons.xl,
    borderWidth: 2,
    borderColor: couleurs.border,
    backgroundColor: couleurs.surface,
    justifyContent: 'flex-end',
  },
  nomMarque: { fontFamily: polices.titre.bold, fontSize: 16, color: couleurs.ink },
  note: { fontFamily: polices.texte.regular, fontSize: 13, color: couleurs.inkMuted },
});
