import { couleurs, polices, rayons, toucheMin } from '@gazexpress/design-tokens';
import { Role } from '@gazexpress/shared-types';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Aiguillage par rôle. Provisoire : en attendant l'authentification, on choisit le rôle à la main.
 * Plus tard : le rôle vient du jeton JWT et l'utilisateur est redirigé automatiquement.
 */
export default function ChoixRole() {
  return (
    <SafeAreaView style={styles.ecran}>
      <View style={styles.contenu}>
        <Text style={styles.titre}>GazExpress Partenaire</Text>
        <Text style={styles.sousTitre}>Rôle (provisoire, avant l’authentification)</Text>
        <Link href="/livreur" style={styles.bouton}>
          <Text style={styles.texteBouton}>Je suis livreur ({Role.LIVREUR})</Text>
        </Link>
        <Link href="/gerant" style={[styles.bouton, styles.boutonSecondaire]}>
          <Text style={[styles.texteBouton, { color: couleurs.ink }]}>Je gère un dépôt ({Role.GERANT_DEPOT})</Text>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: couleurs.ink },
  contenu: { flex: 1, padding: 20, gap: 16, justifyContent: 'center' },
  titre: { fontFamily: polices.titre.extrabold, fontSize: 28, color: '#FFFFFF', letterSpacing: -0.84 },
  sousTitre: { fontFamily: polices.texte.regular, fontSize: 14, color: '#D9CFC8' },
  bouton: {
    minHeight: toucheMin + 12,
    borderRadius: rayons.lg,
    backgroundColor: couleurs.primary,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  boutonSecondaire: { backgroundColor: '#FFFFFF' },
  texteBouton: { fontFamily: polices.texte.semibold, fontSize: 16, color: '#FFFFFF' },
});
