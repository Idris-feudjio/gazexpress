import Ionicons from '@expo/vector-icons/Ionicons';
import { STATUTS_FINAUX, TypeOperation } from '@gazexpress/shared-types';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { CarteAutresMarques, CarteMarque } from '../../components/CarteMarque';
import { Chargement, Ecran } from '../../components/ui';
import { useAdresses, useCommandes, useDerniereCommande, useLivreurFavori, useMarques } from '../../data/hooks';
import { MARQUES_ACCUEIL } from '../../data/mock/donnees';
import { fcfa, formatKg, LIBELLE_STATUT } from '../../lib/format';
import { usePanier } from '../../store/session';
import { couleurs, polices, rayons, typo } from '../../theme';

export default function Accueil() {
  const { width } = useWindowDimensions();
  const largeurCarte = (Math.min(width, 520) - 40 - 12) / 2;
  const { data: marques, isLoading } = useMarques();
  const { data: adresses } = useAdresses();
  const adresse = adresses?.[0];
  const { data: derniere } = useDerniereCommande();
  const { data: favori } = useLivreurFavori(adresse?.id);
  const { data: commandes } = useCommandes();
  const choisirProduit = usePanier((s) => s.choisirProduit);

  const enCours = commandes?.find((c) => !STATUTS_FINAUX.includes(c.statut));
  const marqueDerniere = marques?.find((m) => m.nom === derniere?.marque);

  const recommander = () => {
    if (!derniere || !marqueDerniere) return;
    choisirProduit(marqueDerniere.id, derniere.format, derniere.typeOperation === TypeOperation.CONSIGNE ? TypeOperation.ECHANGE : derniere.typeOperation);
    router.push('/recap');
  };

  return (
    <Ecran>
      <View style={styles.entete}>
        <View style={styles.marqueApp}>
          <Image source={require('../../../assets/logo.png')} style={{ width: 18, height: 33 }} contentFit="contain" />
          <Text style={styles.nomApp}>
            Gaz<Text style={{ color: couleurs.primary }}>Express</Text>
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={styles.icone}>
          <Ionicons name="notifications-outline" size={20} color={couleurs.ink} />
        </Pressable>
      </View>

      {adresse ? (
        <Pressable accessibilityRole="button" style={styles.adresse}>
          <Ionicons name="location-outline" size={18} color={couleurs.primary} />
          <Text style={typo.corpsFort}>
            {adresse.libelle} · {adresse.quartier}
          </Text>
          <Ionicons name="chevron-down" size={14} color={couleurs.inkMuted} />
        </Pressable>
      ) : null}

      {enCours ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/commande/[id]/suivi', params: { id: enCours.id } })}
          style={styles.enCours}
        >
          <View style={styles.pointDirect} />
          <View style={{ flex: 1 }}>
            <Text style={[typo.corpsFort, { color: couleurs.primaryText }]}>{LIBELLE_STATUT[enCours.statut]}</Text>
            <Text style={typo.legende}>
              {enCours.marque} {formatKg(enCours.format)} · suivre ma commande
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={couleurs.primaryText} />
        </Pressable>
      ) : null}

      {derniere && marqueDerniere?.enStock && !enCours ? (
        <View style={styles.hero}>
          <View style={styles.heroHalo} />
          <Image source={require('../../../assets/logo.png')} style={styles.heroLogo} contentFit="contain" />
          <View style={{ gap: 6, maxWidth: 240 }}>
            <Text style={styles.heroSurtitre}>Comme la dernière fois</Text>
            <Text style={styles.heroTitre}>
              {derniere.marque} {formatKg(derniere.format)}
            </Text>
            <Text style={styles.heroTexte}>
              Échange{favori?.libre ? ` · ${favori.prenom} est disponible` : ''}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={recommander} style={({ pressed }) => [styles.heroBouton, pressed && { backgroundColor: couleurs.primaryPressed }]}>
            <Text style={styles.heroBoutonTexte}>Recommander</Text>
            <Text style={styles.heroBoutonPrix}>{fcfa(derniere.prixGaz + derniere.fraisLivraison)}</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={typo.titreSection}>Choisissez votre marque</Text>
      {isLoading || !marques ? (
        <Chargement />
      ) : (
        <View style={styles.grille}>
          {marques
            .filter((m) => MARQUES_ACCUEIL.includes(m.id))
            .map((m) => (
              <CarteMarque
                key={m.id}
                marque={m}
                largeur={largeurCarte}
                maMarque={m.nom === derniere?.marque}
                onPress={() => router.push({ pathname: '/marque/[id]', params: { id: m.id } })}
              />
            ))}
          <CarteAutresMarques largeur={largeurCarte} onPress={() => router.push('/autres-marques')} />
        </View>
      )}
      <Text style={typo.legende}>Seules les marques en stock dans les dépôts partenaires de votre quartier sont proposées.</Text>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  marqueApp: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nomApp: { fontFamily: polices.titre.extrabold, fontSize: 20, letterSpacing: -0.6, color: couleurs.ink },
  icone: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: couleurs.border, backgroundColor: couleurs.surface, alignItems: 'center', justifyContent: 'center' },
  adresse: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: couleurs.border, backgroundColor: couleurs.surface },
  enCours: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: rayons.xl, backgroundColor: couleurs.primarySoft, borderWidth: 1.5, borderColor: '#F5C7A9' },
  pointDirect: { width: 10, height: 10, borderRadius: 5, backgroundColor: couleurs.primary },
  hero: { borderRadius: 24, padding: 20, backgroundColor: couleurs.ink, overflow: 'hidden', gap: 16 },
  heroHalo: { position: 'absolute', right: -60, top: -70, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(242,106,27,0.28)' },
  heroLogo: { position: 'absolute', right: 18, top: 16, width: 54, height: 99 },
  heroSurtitre: { fontFamily: polices.texte.semibold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: '#F7C08A' },
  heroTitre: { fontFamily: polices.titre.bold, fontSize: 24, letterSpacing: -0.5, color: '#FFFFFF' },
  heroTexte: { fontFamily: polices.texte.regular, fontSize: 14, color: '#D9CFC8' },
  heroBouton: { height: 56, borderRadius: 18, backgroundColor: couleurs.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  heroBoutonTexte: { fontFamily: polices.texte.bold, fontSize: 16, color: '#FFFFFF' },
  heroBoutonPrix: { fontFamily: polices.titre.semibold, fontSize: 15, color: '#FFFFFF' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
