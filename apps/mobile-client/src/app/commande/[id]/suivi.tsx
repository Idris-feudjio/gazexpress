import Ionicons from '@expo/vector-icons/Ionicons';
import { StatutCommande as S, TypeOperation } from '@gazexpress/shared-types';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CarteSuivi } from '../../../components/CarteSuivi';
import { Avatar, BoutonPrincipal, BoutonSecondaire, Chargement, Encadre } from '../../../components/ui';
import { useCommande } from '../../../data/hooks';
import { etapeSuivi, formatKg, LIBELLE_STATUT } from '../../../lib/format';
import { couleurs, polices, typo } from '../../../theme';

const ETAPES = ['Confirmée', 'Assignée', 'Récupérée', 'En route', 'Chez vous'];
const PROGRESSION_CARTE: Partial<Record<S, number>> = {
  [S.EN_ATTENTE_ATTRIBUTION]: 0,
  [S.ASSIGNEE_LIVREUR]: 0,
  [S.EN_COURS_RETRAIT_DEPOT]: 0.05,
  [S.EN_ROUTE_CLIENT]: 0.55,
  [S.ARRIVE_DESTINATION]: 1,
};

export default function Suivi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: c } = useCommande(id);

  useEffect(() => {
    if (c?.statut === S.LIVREE_EN_ATTENTE_RETOUR || c?.statut === S.CLOTUREE_RECONCILIEE) {
      if (c.note === undefined) router.replace({ pathname: '/commande/[id]/merci', params: { id } });
    }
  }, [c?.statut, c?.note, id]);

  if (!c) return <Chargement />;

  const etape = etapeSuivi(c.statut);
  const sortie = [S.EN_ROUTE_CLIENT, S.ARRIVE_DESTINATION].includes(c.statut as never);
  const echec = c.statut === S.ECHEC_LIVRAISON || c.statut === S.CLOTUREE_SANS_VENTE;
  const titre =
    c.statut === S.EN_ROUTE_CLIENT && c.etaMinutes
      ? `${c.etaMinutes} min`
      : c.statut === S.ARRIVE_DESTINATION
        ? 'Il est arrivé'
        : LIBELLE_STATUT[c.statut];

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.surface }}>
      <View>
        <CarteSuivi progression={PROGRESSION_CARTE[c.statut] ?? 1} />
        <SafeAreaView edges={['top']} style={styles.barreCarte}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fermer le suivi" onPress={() => router.replace('/accueil')} style={styles.boutonCarte}>
            <Ionicons name="close" size={20} color={couleurs.ink} />
          </Pressable>
          <View style={styles.direct}>
            <View style={styles.pointVert} />
            <Text style={styles.texteDirect}>En direct</Text>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView style={styles.feuille} contentContainerStyle={styles.contenuFeuille}>
        <View style={styles.poignee} />
        <View style={styles.entete}>
          <View style={{ gap: 4, flex: 1 }}>
            <Text style={[typo.corpsFort, { fontSize: 13, color: couleurs.primaryText }]}>
              {c.livreur && !echec ? `${c.livreur.prenom.split(' ')[0]} · ${LIBELLE_STATUT[c.statut].toLowerCase()}` : `Commande ${c.id}`}
            </Text>
            <Text style={styles.titre}>{titre}</Text>
          </View>
          <Text style={[typo.aide, { textAlign: 'right' }]}>
            {c.marque} {formatKg(c.format)}
            {'\n'}
            {c.typeOperation === TypeOperation.ECHANGE ? 'Échange' : 'Consigne'}
          </Text>
        </View>

        {!echec ? (
          <View style={{ gap: 8 }} accessibilityLabel={`Étape ${etape + 1} sur 5 : ${ETAPES[etape]}`}>
            <View style={styles.barre}>
              {ETAPES.map((e, i) => (
                <View key={e} style={[styles.segment, { backgroundColor: i < etape ? couleurs.primary : i === etape ? couleurs.flame : couleurs.surfaceMuted }]} />
              ))}
            </View>
            <View style={styles.barre}>
              {ETAPES.map((e, i) => (
                <Text key={e} style={[styles.libelleEtape, i === etape && { color: couleurs.primaryText, fontFamily: polices.texte.bold }]}>
                  {e}
                </Text>
              ))}
            </View>
          </View>
        ) : (
          <Encadre
            icone="alert-circle-outline"
            variante="danger"
            texte={`Livraison non effectuée${c.motifException ? ` (${c.motifException.toLowerCase()})` : ''}. Le livreur rapporte la bouteille au dépôt ; vous ne payez rien ou êtes remboursé à 100 %.`}
          />
        )}

        {c.statut === S.ARRIVE_DESTINATION ? (
          <BoutonPrincipal
            libelle="Contrôler la bouteille et valider"
            icone="shield-checkmark"
            onPress={() => router.push({ pathname: '/commande/[id]/reception', params: { id: c.id } })}
          />
        ) : null}

        {c.livreur && !echec ? (
          <View style={styles.livreur}>
            <Avatar initiales={c.livreur.initiales} taille={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={typo.corpsFort}>
                {c.livreur.prenom} <Text style={{ color: couleurs.primaryText }}>★ {String(c.livreur.note).replace('.', ',')}</Text>
              </Text>
              <Text style={typo.legende}>{c.livreur.vehicule} · identité vérifiée</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Écrire au livreur" onPress={() => Linking.openURL('sms:')} style={styles.rond}>
              <Ionicons name="chatbubble-outline" size={19} color={couleurs.ink} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Appeler le livreur" onPress={() => Linking.openURL('tel:')} style={[styles.rond, { backgroundColor: couleurs.primary, borderWidth: 0 }]}>
              <Ionicons name="call" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}

        {!echec ? (
          <View style={styles.secours}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.secoursTitre}>Code de secours</Text>
              <Text style={styles.secoursTexte}>Si le scan échoue, donnez ce code au livreur. Reçu aussi par SMS.</Text>
            </View>
            <Text style={styles.secoursCode}>{c.codeSecours.replace(/(\d{3})(\d{3})/, '$1 $2')}</Text>
          </View>
        ) : null}

        {sortie ? (
          <Encadre icone="lock-closed-outline" texte="La bouteille a quitté le dépôt : annulation impossible. En cas d’absence, les frais de livraison restent dus." />
        ) : c.statut === S.EN_ATTENTE_ATTRIBUTION ? (
          <Encadre icone="time-outline" texte="Annulation gratuite tant qu’aucun livreur n’a accepté la course." />
        ) : null}

        {echec ? <BoutonSecondaire libelle="Retour à l’accueil" onPress={() => router.replace('/accueil')} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  barreCarte: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  boutonCarte: { width: 44, height: 44, borderRadius: 22, backgroundColor: couleurs.surface, alignItems: 'center', justifyContent: 'center', elevation: 3, shadowColor: couleurs.ink, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  direct: { height: 44, borderRadius: 22, backgroundColor: couleurs.ink, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  pointVert: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80' },
  texteDirect: { fontFamily: polices.texte.semibold, fontSize: 13, color: '#FFFFFF' },
  feuille: { flex: 1, marginTop: -24, backgroundColor: couleurs.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  contenuFeuille: { padding: 20, paddingTop: 12, gap: 20, paddingBottom: 40 },
  poignee: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDD2C9' },
  entete: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  titre: { fontFamily: polices.titre.bold, fontSize: 28, letterSpacing: -0.84, color: couleurs.ink },
  barre: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  libelleEtape: { flex: 1, textAlign: 'center', fontFamily: polices.texte.semibold, fontSize: 11, color: couleurs.inkMuted },
  livreur: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: couleurs.background },
  rond: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: couleurs.border, backgroundColor: couleurs.surface, alignItems: 'center', justifyContent: 'center' },
  secours: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 20, backgroundColor: couleurs.ink },
  secoursTitre: { fontFamily: polices.texte.semibold, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase', color: '#F7C08A' },
  secoursTexte: { fontFamily: polices.texte.regular, fontSize: 13, lineHeight: 19, color: '#D9CFC8' },
  secoursCode: { fontFamily: polices.titre.bold, fontSize: 24, letterSpacing: 2, color: '#FFFFFF' },
});
