import { DELAIS, TARIFS_DEFAUT, repartirFraisLivraison } from '@gazexpress/business-rules';
import { couleurs, polices, rayons } from '@gazexpress/design-tokens';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Tableau de bord livreur provisoire (maquette « L1 »). */
export default function TableauLivreur() {
  const { livreur } = repartirFraisLivraison(TARIFS_DEFAUT.fraisLivraison);
  return (
    <SafeAreaView style={styles.ecran}>
      <View style={styles.contenu}>
        <Text style={styles.titre}>Salut</Text>
        <View style={styles.carte}>
          <Text style={styles.libelle}>Fonds de sécurité standard</Text>
          <Text style={styles.valeur}>{TARIFS_DEFAUT.fondsSecuriteStandard.toLocaleString('fr-FR')} FCFA</Text>
        </View>
        <View style={styles.carte}>
          <Text style={styles.libelle}>Gain par course (exemple)</Text>
          <Text style={styles.valeur}>{livreur.toLocaleString('fr-FR')} FCFA</Text>
        </View>
        <Text style={styles.note}>
          Exclusivité livreur recommandé : {DELAIS.exclusiviteLivreurFavori / 1000} s
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: couleurs.background },
  contenu: { padding: 20, gap: 12 },
  titre: { fontFamily: polices.titre.bold, fontSize: 28, color: couleurs.ink },
  carte: { backgroundColor: couleurs.surface, borderRadius: rayons.xl, borderWidth: 1, borderColor: couleurs.border, padding: 16, gap: 4 },
  libelle: { fontFamily: polices.texte.semibold, fontSize: 12, color: couleurs.inkMuted },
  valeur: { fontFamily: polices.titre.bold, fontSize: 20, color: couleurs.ink },
  note: { fontFamily: polices.texte.regular, fontSize: 13, color: couleurs.inkMuted },
});
