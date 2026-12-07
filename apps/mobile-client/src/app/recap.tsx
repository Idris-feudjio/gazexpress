import Ionicons from '@expo/vector-icons/Ionicons';
import { TARIFS_DEFAUT, totalCommande } from '@gazexpress/business-rules';
import { ModePaiement, Operateur, TypeOperation } from '@gazexpress/shared-types';
import { telephoneCameroun } from '@gazexpress/validation';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LogoPaiement } from '../components/LogoPaiement';
import { Avatar, BoutonPrincipal, BoutonRetour, Carte, Chargement, Ecran, Encadre, Interrupteur, LigneMontant, Radio } from '../components/ui';
import { useAdresses, useCreerCommande, useLivreurFavori, useMarque, useProfil } from '../data/hooks';
import { fcfa, formatKg, nouvelleCle, telephoneLisible } from '../lib/format';
import { usePanier } from '../store/session';
import { couleurs, polices, typo } from '../theme';

type Choix = 'ORANGE_MONEY' | 'MTN_MOMO' | 'ESPECES';
const MOYENS: { id: Choix; libelle: string; detail: string }[] = [
  { id: 'ORANGE_MONEY', libelle: 'Orange Money', detail: 'Demande de paiement sur un numéro Orange' },
  { id: 'MTN_MOMO', libelle: 'MTN Mobile Money', detail: 'Demande de paiement sur un numéro MTN' },
  { id: 'ESPECES', libelle: 'Espèces', detail: 'À remettre au livreur' },
];

export default function Recap() {
  const panier = usePanier();
  const { data: marque } = useMarque(panier.marqueId ?? '');
  const { data: adresses } = useAdresses();
  const { data: profil } = useProfil();
  const adresse = adresses?.[0];
  const { data: favori } = useLivreurFavori(adresse?.id);
  const creer = useCreerCommande();

  const [repere, setRepere] = useState('');
  const [numero, setNumero] = useState('');
  const [erreurNumero, setErreurNumero] = useState<string | null>(null);
  const [cle] = useState(nouvelleCle);

  useEffect(() => {
    if (adresse && !repere) setRepere(adresse.repereVisuel);
  }, [adresse, repere]);
  useEffect(() => {
    if (profil && !numero) setNumero(telephoneLisible(profil.telephone));
  }, [profil, numero]);

  if (!panier.marqueId || !panier.format || !panier.typeOperation) return <Redirect href="/accueil" />;
  if (!marque || !adresse) return <Chargement />;

  const offre = marque.formats.find((f) => f.format === panier.format);
  if (!offre || offre.prixGaz === null) return <Redirect href="/accueil" />;

  const consigne = panier.typeOperation === TypeOperation.CONSIGNE ? (offre.consigne ?? 0) : 0;
  const frais = TARIFS_DEFAUT.fraisLivraison;
  const total = totalCommande({ prixGaz: offre.prixGaz, fraisLivraison: frais, consigne, type: panier.typeOperation });

  const choix: Choix | null = panier.modePaiement === 'ESPECES' ? 'ESPECES' : panier.operateur;
  const mobile = choix === 'ORANGE_MONEY' || choix === 'MTN_MOMO';
  const nomOperateur = MOYENS.find((m) => m.id === choix)?.libelle ?? '';

  const choisir = (c: Choix) =>
    panier.choisirPaiement(c === 'ESPECES' ? ModePaiement.ESPECES : ModePaiement.MOBILE_MONEY, c === 'ESPECES' ? null : (c as Operateur));

  const payer = () => {
    let numeroNormalise: string | undefined;
    if (mobile) {
      const r = telephoneCameroun.safeParse(numero);
      if (!r.success) return setErreurNumero(`Numéro ${nomOperateur} invalide : 9 chiffres commençant par 6.`);
      numeroNormalise = r.data;
    }
    creer.mutate(
      {
        marqueId: marque.id,
        format: offre.format,
        typeOperation: panier.typeOperation!,
        adresseId: adresse.id,
        paiement: { mode: panier.modePaiement!, operateur: panier.operateur ?? undefined, numero: numeroNormalise },
        livreurPrioritaireId: panier.livreurPrioritaire ? favori?.id : undefined,
        cleIdempotence: cle,
      },
      { onSuccess: (c) => router.replace({ pathname: '/commande/[id]/suivi', params: { id: c.id } }) },
    );
  };

  const libelleBouton = !choix ? 'Choisissez un moyen de paiement' : mobile ? `Payer avec ${nomOperateur}` : 'Confirmer la commande';

  return (
    <Ecran
      pied={
        <>
          <View style={styles.total}>
            <View style={{ gap: 2 }}>
              <Text style={typo.corpsFort}>Total</Text>
              <Text style={typo.legende}>
                Gaz {fcfa(offre.prixGaz, false)} + livraison {fcfa(frais, false)}
                {consigne ? ` + consigne ${fcfa(consigne, false)}` : ''}
              </Text>
            </View>
            <Text style={styles.montantTotal}>{fcfa(total)}</Text>
          </View>
          {creer.isPending && mobile ? (
            <Encadre icone="phone-portrait-outline" variante="alerte" texte={`Validez la demande de paiement reçue sur le ${numero}.`} />
          ) : null}
          <BoutonPrincipal libelle={libelleBouton} icone={choix ? 'lock-closed' : undefined} desactive={!choix} chargement={creer.isPending} onPress={payer} />
        </>
      }
    >
      <BoutonRetour />
      <Text style={typo.titreEcran}>Récapitulatif</Text>

      <Carte style={styles.ligne}>
        <View style={styles.vignette}>
          <Text style={styles.initiales}>{marque.nom.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={typo.titreCarte}>
            {marque.nom} {formatKg(offre.format)}
          </Text>
          <Text style={typo.aide}>{panier.typeOperation === TypeOperation.ECHANGE ? 'Échange · bouteille vide à remettre' : 'Avec consigne · première bouteille'}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.lien}>
          <Text style={[typo.corpsFort, { color: couleurs.primary, fontSize: 14 }]}>Modifier</Text>
        </Pressable>
      </Carte>

      <Carte style={{ gap: 12 }}>
        <View style={styles.ligne}>
          <Ionicons name="location-outline" size={22} color={couleurs.primary} />
          <View style={{ flex: 1 }}>
            <Text style={typo.corpsFort}>
              {adresse.libelle} · {adresse.rue}
            </Text>
            <Text style={typo.aide}>
              {adresse.quartier}, {adresse.ville} · point GPS enregistré
            </Text>
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Text style={[typo.legende, { fontFamily: polices.texte.semibold }]}>Repère visuel (obligatoire)</Text>
          <TextInput value={repere} onChangeText={setRepere} style={styles.champ} accessibilityLabel="Repère visuel" />
        </View>
      </Carte>

      {favori ? (
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: panier.livreurPrioritaire }} onPress={panier.basculerLivreurPrioritaire}>
          <Carte style={styles.ligne}>
            <Avatar initiales={favori.initiales} taille={44} />
            <View style={{ flex: 1 }}>
              <Text style={typo.corpsFort}>{favori.prenom} en priorité</Text>
              <Text style={typo.legende}>
                {favori.libre ? `Libre · ${String(favori.distanceKm).replace('.', ',')} km` : 'Occupé'}. Sinon, le plus proche prend le relais.
              </Text>
            </View>
            <Interrupteur actif={panier.livreurPrioritaire} />
          </Carte>
        </Pressable>
      ) : null}

      <Text style={typo.titreCarte}>Paiement</Text>
      <Carte style={{ paddingVertical: 0 }}>
        {MOYENS.map((m, i) => (
          <Pressable
            key={m.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: choix === m.id }}
            onPress={() => {
              choisir(m.id);
              setErreurNumero(null);
            }}
            style={[styles.moyen, i > 0 && { borderTopWidth: 1, borderTopColor: couleurs.surfaceMuted }]}
          >
            <Radio actif={choix === m.id} />
            <LogoPaiement mode={m.id === 'ESPECES' ? 'ESPECES' : 'MOBILE_MONEY'} operateur={m.id === 'ESPECES' ? null : m.id} />
            <View style={{ flex: 1 }}>
              <Text style={typo.corpsFort}>{m.libelle}</Text>
              <Text style={typo.legende}>{m.detail}</Text>
            </View>
          </Pressable>
        ))}
      </Carte>

      {choix !== 'ESPECES' ? (
        <Carte style={{ gap: 8 }}>
          <Text style={typo.corpsFort}>{mobile ? `Numéro ${nomOperateur} à débiter` : 'Numéro de paiement'}</Text>
          <View style={[styles.champTel, erreurNumero && { borderColor: couleurs.danger }]}>
            <Text style={styles.indicatif}>+237</Text>
            <TextInput
              value={numero}
              onChangeText={(t) => {
                setNumero(t);
                setErreurNumero(null);
              }}
              keyboardType="phone-pad"
              style={styles.saisieTel}
              accessibilityLabel="Numéro de téléphone"
            />
          </View>
          <Text style={[typo.legende, erreurNumero && { color: couleurs.danger }]}>
            {erreurNumero ?? `Prérempli avec le numéro de votre compte. Modifiez-le pour payer avec un autre numéro${mobile ? ` ${nomOperateur}` : ''}.`}
          </Text>
        </Carte>
      ) : null}

      <Text style={typo.legende}>
        {!choix
          ? 'Choisissez comment vous souhaitez payer.'
          : mobile
            ? 'Débité maintenant, remboursé automatiquement si la commande est annulée avant le retrait au dépôt.'
            : `Vous payez ${fcfa(total)} au livreur, à la réception de la bouteille.`}
      </Text>

      <View style={{ gap: 8 }}>
        <LigneMontant libelle={`Gaz ${marque.nom} ${formatKg(offre.format)}`} valeur={fcfa(offre.prixGaz)} />
        {consigne ? <LigneMontant libelle="Consigne" valeur={fcfa(consigne)} /> : null}
        <LigneMontant libelle="Livraison" valeur={fcfa(frais)} />
        <LigneMontant libelle="Livraison estimée" valeur="25 à 40 min" couleur={couleurs.successText} />
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vignette: { width: 44, height: 44, borderRadius: 12, backgroundColor: couleurs.primary, alignItems: 'center', justifyContent: 'center' },
  initiales: { fontFamily: polices.titre.extrabold, fontSize: 14, color: '#FFFFFF' },
  lien: { height: 44, justifyContent: 'center' },
  champ: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: couleurs.control, paddingHorizontal: 14, fontFamily: polices.texte.regular, fontSize: 15, color: couleurs.ink, backgroundColor: couleurs.surface },
  moyen: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12 },
  champTel: { flexDirection: 'row', height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: couleurs.control, overflow: 'hidden' },
  indicatif: { paddingHorizontal: 12, textAlignVertical: 'center', lineHeight: 52, backgroundColor: couleurs.surfaceMuted, fontFamily: polices.texte.semibold, fontSize: 15, color: couleurs.ink },
  saisieTel: { flex: 1, paddingHorizontal: 14, fontFamily: polices.texte.medium, fontSize: 16, letterSpacing: 0.6, color: couleurs.ink },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  montantTotal: { fontFamily: polices.titre.bold, fontSize: 22, letterSpacing: -0.44, color: couleurs.ink },
});

