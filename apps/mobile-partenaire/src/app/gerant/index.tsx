import { transitionsDepuis } from '@gazexpress/business-rules';
import { couleurs, polices, rayons } from '@gazexpress/design-tokens';
import { Acteur, StatutCommande } from '@gazexpress/shared-types';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Les actions du gérant découlent de la table des transitions partagée. */
const ACTIONS_GERANT = Object.values(StatutCommande).flatMap((statut) =>
  transitionsDepuis(statut).filter((t) => t.acteurs.includes(Acteur.GERANT_DEPOT)),
);

/** Tableau du gérant provisoire (maquette « G1 », pensée pour tablette). */
export default function TableauGerant() {
  return (
    <SafeAreaView style={styles.ecran}>
      <View style={styles.contenu}>
        <Text style={styles.titre}>À traiter</Text>
        <Text style={styles.sousTitre}>Actions possibles pour un gérant de dépôt :</Text>
        {ACTIONS_GERANT.map((t) => (
          <View key={`${t.de}-${t.vers}`} style={styles.carte}>
            <Text style={styles.action}>{t.description}</Text>
            <Text style={styles.detail}>
              {t.de} → {t.vers}
            </Text>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: couleurs.background },
  contenu: { padding: 24, gap: 12 },
  titre: { fontFamily: polices.titre.bold, fontSize: 28, color: couleurs.ink },
  sousTitre: { fontFamily: polices.texte.regular, fontSize: 14, color: couleurs.inkMuted },
  carte: { backgroundColor: couleurs.surface, borderRadius: rayons.xl, borderWidth: 1, borderColor: couleurs.border, padding: 16, gap: 4 },
  action: { fontFamily: polices.texte.semibold, fontSize: 15, color: couleurs.ink },
  detail: { fontFamily: polices.texte.regular, fontSize: 12, color: couleurs.inkMuted },
});
