import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatKg, fcfa } from '../lib/format';
import type { Marque } from '../data/types';
import { couleurs, polices, rayons } from '../theme';
import { Pastille } from './ui';

export function CarteMarque({ marque, maMarque, largeur, onPress }: { marque: Marque; maMarque: boolean; largeur: number; onPress: () => void }) {
  const prixMin = Math.min(...marque.formats.map((f) => f.prixGaz ?? Infinity));
  const plusieurs = marque.formats.filter((f) => f.prixGaz !== null).length > 1;
  const desactivee = !marque.enStock;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${marque.nom}${desactivee ? ', épuisé' : ''}`}
      accessibilityState={{ disabled: desactivee }}
      disabled={desactivee}
      onPress={onPress}
      style={({ pressed }) => [
        styles.carte,
        { width: largeur, borderColor: maMarque ? couleurs.primary : couleurs.border },
        desactivee && { opacity: 0.55 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={styles.scene}>
        <View style={styles.halo} />
        {marque.image ? (
          <Image
            source={marque.image}
            style={marque.imageEnCadre ? styles.photo : styles.bouteille}
            contentFit={marque.imageEnCadre ? 'cover' : 'contain'}
          />
        ) : (
          <View style={styles.plus}>
            <Text style={styles.textePlus}>+</Text>
          </View>
        )}
      </View>
      <View style={{ gap: 2 }}>
        <Text style={styles.nom} numberOfLines={1}>
          {marque.nom}
        </Text>
        <Text style={styles.formats}>{marque.formats.map((f) => formatKg(f.format).replace(' kg', '')).join(' · ')} kg</Text>
        <Text style={styles.prix}>{Number.isFinite(prixMin) ? `${plusieurs ? 'dès ' : ''}${fcfa(prixMin)}` : 'Selon le dépôt'}</Text>
      </View>
      <View style={styles.etiquette}>
        <Pastille texte={desactivee ? 'Épuisé' : maMarque ? 'Ma marque' : 'En stock'} variante={desactivee ? 'neutre' : maMarque ? 'braise' : 'succes'} />
      </View>
    </Pressable>
  );
}

export function CarteAutresMarques({ largeur, onPress }: { largeur: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.carte, { width: largeur, borderColor: couleurs.border }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={styles.scene}>
        <View style={styles.halo} />
        <View style={styles.plus}>
          <Text style={styles.textePlus}>+</Text>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <Text style={styles.nom}>Autres marques</Text>
        <Text style={styles.formats}>SCTM et autres</Text>
        <Text style={styles.prix}>Selon le dépôt</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: couleurs.surface,
    borderRadius: 22,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  scene: { height: 116, alignItems: 'center', justifyContent: 'flex-end' },
  halo: { position: 'absolute', bottom: 0, width: 110, height: 110, borderRadius: 55, backgroundColor: '#FBEEE4' },
  bouteille: { width: 80, height: 104 },
  photo: { width: 68, height: 104, borderRadius: rayons.md },
  plus: { width: 64, height: 64, borderRadius: 20, backgroundColor: couleurs.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  textePlus: { fontFamily: polices.titre.bold, fontSize: 30, color: couleurs.primaryText },
  nom: { fontFamily: polices.titre.bold, fontSize: 16, color: couleurs.ink, letterSpacing: -0.16 },
  formats: { fontFamily: polices.texte.regular, fontSize: 12, color: couleurs.inkMuted },
  prix: { fontFamily: polices.texte.semibold, fontSize: 13, color: couleurs.primaryText, marginTop: 2 },
  etiquette: { position: 'absolute', top: 12, left: 12 },
});
