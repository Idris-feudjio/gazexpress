import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoutonPrincipal, BoutonRetour, BoutonSecondaire, CaseACocher, Chargement, Ecran } from '../../../components/ui';
import { useCommande, useRefuserBouteille, useValiderReception } from '../../../data/hooks';
import { formatKg } from '../../../lib/format';
import { couleurs, polices, rayons, typo } from '../../../theme';

const MOTIFS_REFUS = ['Odeur de gaz', 'Capsule abîmée', 'Mauvaise marque ou format', 'Bouteille endommagée'];

export default function Reception() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c } = useCommande(id);
  const valider = useValiderReception(id);
  const refuser = useRefuserBouteille(id);
  const [controles, setControles] = useState([false, false, false, false]);
  const [scanner, setScanner] = useState(false);
  const [refus, setRefus] = useState(false);
  const [motif, setMotif] = useState<string | null>(null);

  if (!c) return <Chargement />;

  const libelles = ['Capsule scellée et intacte', 'Aucune odeur de gaz', 'Joint présent, en bon état', `${c.marque} ${formatKg(c.format)}, comme commandé`];
  const nb = controles.filter(Boolean).length;
  const pret = nb === 4;

  const validerScan = () =>
    valider.mutate(undefined, {
      onSuccess: () => {
        setScanner(false);
        router.replace({ pathname: '/commande/[id]/merci', params: { id } });
      },
    });

  return (
    <Ecran>
      <BoutonRetour />
      <View style={{ gap: 6 }}>
        <Text style={[typo.corpsFort, { fontSize: 13, color: couleurs.primaryText }]}>{c.livreur?.prenom.split(' ')[0] ?? 'Le livreur'} est devant chez vous</Text>
        <Text style={typo.titreEcran}>Contrôlez avant de valider</Text>
      </View>

      <View style={styles.liste} accessibilityLabel="Contrôle de sécurité">
        {libelles.map((l, i) => (
          <Pressable
            key={l}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: controles[i] }}
            onPress={() => setControles((p) => p.map((v, j) => (j === i ? !v : v)))}
            style={[styles.controle, i > 0 && { borderTopWidth: 1, borderTopColor: couleurs.surfaceMuted }]}
          >
            <CaseACocher cochee={!!controles[i]} />
            <Text style={typo.corps}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[typo.corpsFort, { fontSize: 13, color: pret ? couleurs.success : couleurs.inkMuted }]}>
        {pret ? 'Tout est conforme · 4 / 4' : `${nb} / 4 points vérifiés`}
      </Text>

      <BoutonPrincipal libelle={pret ? 'Scanner le QR du livreur' : 'Cochez les 4 points pour scanner'} icone={pret ? 'scan' : undefined} desactive={!pret} onPress={() => setScanner(true)} />

      <View style={styles.secours}>
        <Text style={[typo.aide, { flex: 1 }]}>
          <Text style={{ fontFamily: polices.texte.semibold, color: couleurs.ink }}>Code de secours</Text>
          {'\n'}Si le scan échoue, donnez ce code au livreur.
        </Text>
        <Text style={styles.code}>{c.codeSecours.replace(/(\d{3})(\d{3})/, '$1 $2')}</Text>
      </View>

      <View style={styles.danger}>
        <Text style={[typo.titreCarte, { fontSize: 15, color: couleurs.dangerText }]}>Odeur de gaz ou capsule abîmée ?</Text>
        <Text style={[typo.aide, { color: couleurs.dangerText }]}>Refusez-la : vous ne payez rien (ou êtes remboursé à 100 %) et le livreur la rapporte au dépôt.</Text>
        {!refus ? (
          <BoutonSecondaire danger libelle="Refuser la bouteille" onPress={() => setRefus(true)} />
        ) : (
          <View style={{ gap: 10 }}>
            <View style={styles.motifs}>
              {MOTIFS_REFUS.map((m) => (
                <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: motif === m }} onPress={() => setMotif(m)} style={[styles.motif, motif === m && styles.motifActif]}>
                  <Text style={[typo.corps, { fontSize: 14 }, motif === m && { color: couleurs.danger, fontFamily: polices.texte.semibold }]}>{m}</Text>
                </Pressable>
              ))}
            </View>
            <BoutonPrincipal
              libelle="Confirmer le refus"
              variante="charbon"
              desactive={!motif}
              chargement={refuser.isPending}
              onPress={() => refuser.mutate(motif!, { onSuccess: () => router.replace({ pathname: '/commande/[id]/suivi', params: { id } }) })}
            />
          </View>
        )}
      </View>

      <Modal visible={scanner} animationType="slide" onRequestClose={() => setScanner(false)}>
        <SafeAreaView style={styles.camera}>
          <View style={styles.barreCamera}>
            <BoutonRetour icone="close" surSombre onPress={() => setScanner(false)} />
            <Text style={styles.titreCamera}>Visez le QR du livreur</Text>
          </View>
          <View style={styles.viseur}>
            <View style={[styles.coin, { top: 0, left: 0, borderLeftWidth: 4, borderTopWidth: 4 }]} />
            <View style={[styles.coin, { top: 0, right: 0, borderRightWidth: 4, borderTopWidth: 4 }]} />
            <View style={[styles.coin, { bottom: 0, left: 0, borderLeftWidth: 4, borderBottomWidth: 4 }]} />
            <View style={[styles.coin, { bottom: 0, right: 0, borderRightWidth: 4, borderBottomWidth: 4 }]} />
            <Ionicons name="qr-code-outline" size={96} color="rgba(255,255,255,0.25)" />
          </View>
          <View style={{ padding: 20, gap: 12 }}>
            <Text style={styles.aideCamera}>Caméra simulée (données de démonstration). Le vrai scan utilisera expo-camera.</Text>
            <BoutonPrincipal libelle="Simuler un scan réussi" icone="checkmark-circle" chargement={valider.isPending} onPress={validerScan} />
          </View>
        </SafeAreaView>
      </Modal>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  liste: { backgroundColor: couleurs.surface, borderRadius: rayons.xl, borderWidth: 1, borderColor: couleurs.border, paddingHorizontal: 16 },
  controle: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 },
  secours: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: rayons.lg, backgroundColor: couleurs.surfaceMuted },
  code: { fontFamily: polices.titre.bold, fontSize: 20, letterSpacing: 1.6, color: couleurs.ink },
  danger: { gap: 10, padding: 16, borderRadius: rayons.xl, backgroundColor: couleurs.dangerSoft },
  motifs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  motif: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: '#F5C9C2', backgroundColor: couleurs.surface },
  motifActif: { borderColor: couleurs.danger, borderWidth: 1.5 },
  camera: { flex: 1, backgroundColor: '#0E0B0A' },
  barreCamera: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20 },
  titreCamera: { fontFamily: polices.texte.semibold, fontSize: 16, color: '#FFFFFF' },
  viseur: { alignSelf: 'center', marginTop: 40, width: 250, height: 250, alignItems: 'center', justifyContent: 'center' },
  coin: { position: 'absolute', width: 44, height: 44, borderColor: couleurs.flame, borderRadius: 6 },
  aideCamera: { fontFamily: polices.texte.regular, fontSize: 13, color: '#B5A89F', textAlign: 'center', marginTop: 'auto' },
});
