import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, BoutonPrincipal, Carte, Chargement, Ecran, Interrupteur } from '../../../components/ui';
import { useCommande, useNoterCommande } from '../../../data/hooks';
import { formatKg } from '../../../lib/format';
import { usePanier } from '../../../store/session';
import { couleurs, polices, typo } from '../../../theme';

const TAGS = ['Rapide', 'Courtois', 'Bouteille propre'];

export default function Merci() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c } = useCommande(id);
  const noter = useNoterCommande(id);
  const vider = usePanier((s) => s.vider);
  const [note, setNote] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [recommander, setRecommander] = useState(false);

  if (!c) return <Chargement />;
  const prenom = c.livreur?.prenom ?? 'le livreur';

  const terminer = () => {
    const fin = () => {
      vider();
      router.replace('/accueil');
    };
    if (note === 0) return fin();
    noter.mutate({ note, tags, recommander }, { onSuccess: fin });
  };

  return (
    <Ecran
      pied={<BoutonPrincipal libelle={note ? 'Envoyer et terminer' : 'Passer'} onPress={terminer} chargement={noter.isPending} />}
      styleContenu={{ paddingTop: 48 }}
    >
      <View style={styles.entete}>
        <View style={styles.succes}>
          <Ionicons name="checkmark" size={40} color="#FFFFFF" />
        </View>
        <Text style={typo.titreEcran}>Livraison validée</Text>
        <Text style={typo.aide}>
          {c.marque} {formatKg(c.format)} · reçu envoyé par SMS
        </Text>
      </View>

      <Carte style={{ gap: 18, alignItems: 'center', padding: 20 }}>
        <View style={styles.ligne}>
          {c.livreur ? <Avatar initiales={c.livreur.initiales} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={typo.corpsFort}>Comment était la livraison ?</Text>
            <Text style={typo.aide}>Votre note pour {prenom}</Text>
          </View>
        </View>
        <View style={styles.etoiles} accessibilityRole="radiogroup" accessibilityLabel="Note sur 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} accessibilityRole="radio" accessibilityLabel={`${n} sur 5`} accessibilityState={{ checked: note === n }} onPress={() => setNote(n)} style={styles.etoile}>
              <Ionicons name={n <= note ? 'star' : 'star-outline'} size={36} color={n <= note ? couleurs.amber : couleurs.control} />
            </Pressable>
          ))}
        </View>
        <View style={styles.tags}>
          {TAGS.map((t) => {
            const actif = tags.includes(t);
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityState={{ selected: actif }}
                onPress={() => setTags((p) => (actif ? p.filter((x) => x !== t) : [...p, t]))}
                style={[styles.tag, actif && styles.tagActif]}
              >
                <Text style={[typo.corps, { fontSize: 14 }, actif && { color: couleurs.primaryText, fontFamily: polices.texte.semibold }]}>{t}</Text>
              </Pressable>
            );
          })}
        </View>
      </Carte>

      {c.livreur ? (
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: recommander }} onPress={() => setRecommander((v) => !v)}>
          <Carte style={[styles.ligne, { borderWidth: 2, borderColor: recommander ? couleurs.primary : couleurs.border, backgroundColor: recommander ? '#FFF7F1' : couleurs.surface }]}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={typo.corpsFort}>Recommander {prenom.split(' ')[0]} pour cette adresse</Text>
              <Text style={typo.aide}>Vos prochaines commandes lui seront proposées en premier. Sans réponse sous 40 s, un autre livreur prend le relais.</Text>
            </View>
            <Interrupteur actif={recommander} />
          </Carte>
        </Pressable>
      ) : null}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  entete: { alignItems: 'center', gap: 10 },
  succes: { width: 84, height: 84, borderRadius: 42, backgroundColor: couleurs.success, alignItems: 'center', justifyContent: 'center', borderWidth: 10, borderColor: couleurs.successSoft, marginBottom: 8 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' },
  etoiles: { flexDirection: 'row', gap: 4 },
  etoile: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tag: { height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: couleurs.border, backgroundColor: couleurs.surface, justifyContent: 'center' },
  tagActif: { borderColor: couleurs.primary, borderWidth: 1.5, backgroundColor: couleurs.primarySoft },
});
