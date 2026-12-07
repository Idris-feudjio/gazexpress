import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { couleurs, polices, rayons, toucheMin, typo } from '../theme';

type NomIcone = ComponentProps<typeof Ionicons>['name'];

/** Écran standard : fond crème, contenu défilant, pied fixe optionnel (boutons d'action). */
export function Ecran({
  children,
  pied,
  fond = couleurs.background,
  defilant = true,
  styleContenu,
}: {
  children: ReactNode;
  pied?: ReactNode;
  fond?: string;
  defilant?: boolean;
  styleContenu?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: fond }} edges={['top']}>
      {defilant ? (
        <ScrollView contentContainerStyle={[styles.contenu, styleContenu]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.contenu, { flex: 1 }, styleContenu]}>{children}</View>
      )}
      {pied ? <SafeAreaView edges={['bottom']} style={styles.pied}>{pied}</SafeAreaView> : null}
    </SafeAreaView>
  );
}

export function BoutonRetour({ icone = 'chevron-back', surSombre = false, onPress }: { icone?: NomIcone; surSombre?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retour"
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
      style={({ pressed }) => [
        styles.retour,
        surSombre && { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 0 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name={icone} size={20} color={surSombre ? '#FFFFFF' : couleurs.ink} />
    </Pressable>
  );
}

export function BoutonPrincipal({
  libelle,
  onPress,
  desactive,
  chargement,
  icone,
  variante = 'braise',
}: {
  libelle: string;
  onPress: () => void;
  desactive?: boolean;
  chargement?: boolean;
  icone?: NomIcone;
  variante?: 'braise' | 'charbon' | 'succes';
}) {
  const fond = { braise: couleurs.primary, charbon: couleurs.ink, succes: couleurs.success }[variante];
  const inactif = desactive || chargement;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactif, busy: !!chargement }}
      disabled={inactif}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bouton,
        { backgroundColor: desactive ? couleurs.border : pressed ? couleurs.primaryPressed : fond },
      ]}
    >
      {chargement ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <>
          {icone ? <Ionicons name={icone} size={20} color={desactive ? couleurs.inkMuted : '#FFFFFF'} /> : null}
          <Text style={[styles.texteBouton, desactive && { color: couleurs.inkMuted, fontFamily: polices.texte.semibold }]}>{libelle}</Text>
        </>
      )}
    </Pressable>
  );
}

export function BoutonSecondaire({ libelle, onPress, danger }: { libelle: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.boutonSecondaire,
        danger && { borderColor: couleurs.danger, borderWidth: 1.5 },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={[typo.corpsFort, danger && { color: couleurs.danger }]}>{libelle}</Text>
    </Pressable>
  );
}

export function Carte({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.carte, style]}>{children}</View>;
}

type VariantePastille = 'succes' | 'neutre' | 'braise' | 'alerte';
export function Pastille({ texte, variante = 'neutre' }: { texte: string; variante?: VariantePastille }) {
  const v = {
    succes: [couleurs.successSoft, couleurs.successText],
    neutre: [couleurs.surfaceMuted, couleurs.inkMuted],
    braise: ['#FFE4D1', couleurs.primaryText],
    alerte: [couleurs.warningSoft, couleurs.warningText],
  }[variante];
  return (
    <View style={[styles.pastille, { backgroundColor: v[0] }]}>
      <Text style={[styles.textePastille, { color: v[1] }]}>{texte}</Text>
    </View>
  );
}

export function Avatar({ initiales, taille = 48, fond = couleurs.ink }: { initiales: string; taille?: number; fond?: string }) {
  return (
    <View style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: fond, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: polices.titre.bold, color: '#FFFFFF', fontSize: taille * 0.3 }}>{initiales}</Text>
    </View>
  );
}

export function Radio({ actif }: { actif: boolean }) {
  return (
    <View style={[styles.radio, { borderColor: actif ? couleurs.primary : couleurs.control }]}>
      {actif ? <View style={styles.radioPoint} /> : null}
    </View>
  );
}

export function CaseACocher({ cochee }: { cochee: boolean }) {
  return (
    <View
      style={[
        styles.case,
        cochee ? { backgroundColor: couleurs.success, borderWidth: 0 } : { borderColor: couleurs.control },
      ]}
    >
      {cochee ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
    </View>
  );
}

export function Interrupteur({ actif }: { actif: boolean }) {
  return (
    <View style={[styles.rail, { backgroundColor: actif ? couleurs.primary : '#A89A90', alignItems: actif ? 'flex-end' : 'flex-start' }]}>
      <View style={styles.bouton_interrupteur} />
    </View>
  );
}

export function LigneMontant({ libelle, valeur, fort, couleur }: { libelle: string; valeur: string; fort?: boolean; couleur?: string }) {
  return (
    <View style={styles.ligneMontant}>
      <Text style={[fort ? typo.corpsFort : typo.aide, couleur ? { color: couleur } : null]}>{libelle}</Text>
      <Text style={[fort ? typo.montant : typo.aide, couleur ? { color: couleur } : null]}>{valeur}</Text>
    </View>
  );
}

export function Encadre({ icone, texte, variante = 'info' }: { icone: NomIcone; texte: string; variante?: 'info' | 'alerte' | 'danger' }) {
  const v = {
    info: [couleurs.surfaceMuted, couleurs.ink, couleurs.primary],
    alerte: [couleurs.warningSoft, couleurs.warningText, couleurs.warningText],
    danger: [couleurs.dangerSoft, couleurs.dangerText, couleurs.danger],
  }[variante];
  return (
    <View style={[styles.encadre, { backgroundColor: v[0] }]}>
      <Ionicons name={icone} size={18} color={v[2]} style={{ marginTop: 1 }} />
      <Text style={[typo.aide, { color: v[1], flex: 1 }]}>{texte}</Text>
    </View>
  );
}

export function Chargement() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator color={couleurs.primary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 20, gap: 16, paddingBottom: 32 },
  pied: {
    backgroundColor: couleurs.surface,
    borderTopWidth: 1,
    borderTopColor: couleurs.border,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 12,
  },
  retour: {
    width: toucheMin,
    height: toucheMin,
    borderRadius: toucheMin / 2,
    borderWidth: 1,
    borderColor: couleurs.border,
    backgroundColor: couleurs.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bouton: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  texteBouton: { fontFamily: polices.texte.bold, fontSize: 16, color: '#FFFFFF' },
  boutonSecondaire: {
    height: 48,
    borderRadius: rayons.md,
    borderWidth: 1,
    borderColor: couleurs.border,
    backgroundColor: couleurs.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  carte: {
    backgroundColor: couleurs.surface,
    borderRadius: rayons.xl,
    borderWidth: 1,
    borderColor: couleurs.border,
    padding: 16,
  },
  pastille: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  textePastille: { fontFamily: polices.texte.bold, fontSize: 11 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: couleurs.primary },
  case: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rail: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  bouton_interrupteur: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF' },
  ligneMontant: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  encadre: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: rayons.md, alignItems: 'flex-start' },
});
