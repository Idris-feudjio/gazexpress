import Ionicons from '@expo/vector-icons/Ionicons';
import { TypeOperation, type FormatKg } from '@gazexpress/shared-types';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BoutonPrincipal, BoutonRetour, Chargement, Ecran, Encadre, Radio } from '../../components/ui';
import { useMarque } from '../../data/hooks';
import { fcfa, formatKg } from '../../lib/format';
import { usePanier } from '../../store/session';
import { couleurs, polices, rayons, typo } from '../../theme';

export default function EcranMarque() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: marque, isLoading } = useMarque(id);
  const choisirProduit = usePanier((s) => s.choisirProduit);
  const [format, setFormat] = useState<FormatKg | null>(null);
  const [type, setType] = useState<TypeOperation>(TypeOperation.ECHANGE);

  if (isLoading || !marque) return <Chargement />;

  const offres = marque.formats;
  const formatActif = format ?? offres.find((o) => o.format === 12.5 && o.prixGaz !== null)?.format ?? offres.find((o) => o.prixGaz !== null)?.format ?? null;
  const offre = offres.find((o) => o.format === formatActif);
  const echange = type === TypeOperation.ECHANGE;
  const prixAffiche = !offre?.prixGaz
    ? 'Prix sur demande'
    : echange
      ? fcfa(offre.prixGaz)
      : offre.consigne
        ? fcfa(offre.prixGaz + offre.consigne)
        : `${fcfa(offre.prixGaz)} + consigne`;

  const continuer = () => {
    if (!offre || offre.prixGaz === null) return;
    choisirProduit(marque.id, offre.format, type);
    router.push('/recap');
  };

  return (
    <Ecran
      pied={
        <View style={styles.pied}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={typo.legende}>
              {marque.nom} {formatActif ? formatKg(formatActif) : ''} · {echange ? 'Échange' : 'Avec consigne'}
            </Text>
            <Text style={typo.montant}>{prixAffiche}</Text>
          </View>
          <View style={{ width: 170 }}>
            <BoutonPrincipal libelle="Continuer" icone="arrow-forward" onPress={continuer} desactive={!offre?.prixGaz} />
          </View>
        </View>
      }
    >
      <BoutonRetour />
      <View style={styles.entete}>
        <View style={styles.vignette}>
          {marque.image ? (
            <Image source={marque.image} style={marque.imageEnCadre ? { width: 44, height: 60, borderRadius: 10 } : { width: 46, height: 60 }} contentFit={marque.imageEnCadre ? 'cover' : 'contain'} />
          ) : (
            <Text style={styles.initiale}>{marque.nom.slice(0, 2).toUpperCase()}</Text>
          )}
        </View>
        <View style={{ gap: 4 }}>
          <Text style={typo.titreEcran}>{marque.nom}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={[styles.point, { backgroundColor: marque.enStock ? couleurs.success : couleurs.control }]} />
            <Text style={[typo.corpsFort, { fontSize: 14, color: marque.enStock ? couleurs.successText : couleurs.inkMuted }]}>
              {marque.enStock ? 'En stock près de chez vous' : 'Épuisé pour le moment'}
            </Text>
          </View>
        </View>
      </View>

      <Text style={typo.titreCarte}>Format</Text>
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {offres.map((o) => {
          const actif = o.format === formatActif;
          const indispo = o.prixGaz === null;
          return (
            <Pressable
              key={o.format}
              accessibilityRole="radio"
              accessibilityState={{ checked: actif, disabled: indispo }}
              disabled={indispo}
              onPress={() => setFormat(o.format)}
              style={[styles.format, { borderColor: actif ? couleurs.primary : couleurs.border, backgroundColor: actif ? '#FFF7F1' : couleurs.surface }, indispo && { opacity: 0.6 }]}
            >
              <View style={[styles.iconeFormat, { backgroundColor: actif ? '#FFE4D1' : couleurs.surfaceMuted }]}>
                <Ionicons name="flame-outline" size={o.format === 6 ? 18 : o.format === 12.5 ? 22 : 26} color={actif ? couleurs.primary : couleurs.inkMuted} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typo.montant]}>{formatKg(o.format)}</Text>
                <Text style={typo.aide}>{o.usage}</Text>
              </View>
              <Text style={[typo.corpsFort, { fontFamily: polices.titre.semibold, fontSize: 14 }]}>{o.prixGaz ? fcfa(o.prixGaz) : 'Sur demande'}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={typo.titreCarte}>Vous avez une bouteille vide ?</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {[
          { v: TypeOperation.ECHANGE, l: 'Oui · Échange' },
          { v: TypeOperation.CONSIGNE, l: 'Non · Consigne' },
        ].map(({ v, l }) => {
          const actif = type === v;
          return (
            <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: actif }} onPress={() => setType(v)} style={[styles.optionSegment, actif && styles.optionActive]}>
              <Radio actif={actif} />
              <Text style={[typo.corps, actif && { fontFamily: polices.texte.bold }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
      <Encadre
        icone="shield-checkmark-outline"
        texte={
          echange
            ? `Préparez une bouteille vide ${marque.nom} ${formatActif ? formatKg(formatActif) : ''}. Le livreur la contrôle (marque, format, état) avant de vous remettre la pleine.`
            : offre?.consigne
              ? `Première bouteille : la consigne de ${fcfa(offre.consigne)} s’ajoute au prix. Vous gardez la bouteille pour vos prochains échanges.`
              : 'Première bouteille : le dépôt vous indiquera le montant de la consigne. Vous gardez la bouteille pour vos prochains échanges.'
        }
      />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  pied: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vignette: { width: 64, height: 72, borderRadius: rayons.lg, backgroundColor: couleurs.primarySoft, alignItems: 'center', justifyContent: 'center' },
  initiale: { fontFamily: polices.titre.extrabold, fontSize: 20, color: couleurs.primaryText },
  point: { width: 8, height: 8, borderRadius: 4 },
  format: { minHeight: 76, borderRadius: rayons.xl, borderWidth: 2, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconeFormat: { width: 48, height: 52, borderRadius: rayons.md, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', gap: 10 },
  optionSegment: { flex: 1, minHeight: 56, borderRadius: rayons.lg, borderWidth: 2, borderColor: couleurs.border, backgroundColor: couleurs.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  optionActive: { borderColor: couleurs.primary, backgroundColor: '#FFF7F1' },
});
