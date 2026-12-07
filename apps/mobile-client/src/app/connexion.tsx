import { telephoneCameroun } from '@gazexpress/validation';
import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoutonPrincipal } from '../components/ui';
import { api, ErreurApi } from '../data';
import { CODE_OTP_DEMO } from '../data/mock/donnees';
import { telephoneLisible } from '../lib/format';
import { useSession } from '../store/session';
import { couleurs, polices, rayons } from '../theme';

export default function Connexion() {
  const connecter = useSession((s) => s.connecter);
  const [saisie, setSaisie] = useState('');
  const [telephone, setTelephone] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const demander = useMutation({
    mutationFn: (tel: string) => api.demanderCode(tel),
    onSuccess: (_d, tel) => setTelephone(tel),
  });
  const verifier = useMutation({
    mutationFn: () => api.verifierCode(telephone!, code),
    onSuccess: (u) => {
      connecter(u);
      router.replace('/accueil');
    },
    onError: (e) => setErreur(e instanceof ErreurApi ? e.message : 'Connexion impossible, réessayez.'),
  });

  const envoyerNumero = () => {
    const r = telephoneCameroun.safeParse(saisie);
    if (!r.success) return setErreur('Numéro camerounais attendu : 9 chiffres commençant par 6.');
    setErreur(null);
    demander.mutate(r.data);
  };

  return (
    <SafeAreaView style={styles.ecran}>
      <StatusBar style="light" />
      <View style={styles.halo} pointerEvents="none" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.marque}>
          <Image source={require('../../assets/logo.png')} style={{ width: 110, height: 200 }} contentFit="contain" accessibilityLabel="Logo GazExpress" />
          <Text style={styles.nom}>
            Gaz<Text style={{ color: couleurs.flame }}>Express</Text>
          </Text>
          <Text style={styles.slogan}>Votre bouteille de gaz,{'\n'}livrée et contrôlée chez vous.</Text>
        </View>

        <View style={styles.formulaire}>
          {!telephone ? (
            <>
              <Text style={styles.libelle}>Votre numéro de téléphone</Text>
              <View style={styles.champ}>
                <Text style={styles.indicatif}>+237</Text>
                <TextInput
                  value={saisie}
                  onChangeText={(t) => {
                    setSaisie(t);
                    setErreur(null);
                  }}
                  placeholder="6XX XX XX XX"
                  placeholderTextColor="#8C7F77"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  style={styles.saisie}
                  accessibilityLabel="Numéro de téléphone"
                />
              </View>
              {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
              <BoutonPrincipal libelle="Recevoir le code par SMS" onPress={envoyerNumero} chargement={demander.isPending} desactive={saisie.trim().length < 9} />
              <Text style={styles.aide}>Connexion par code SMS. Aucun mot de passe.</Text>
            </>
          ) : (
            <>
              <Text style={styles.libelle}>Code envoyé au {telephoneLisible(telephone)}</Text>
              <TextInput
                value={code}
                onChangeText={(t) => {
                  setCode(t.replace(/\D/g, '').slice(0, 6));
                  setErreur(null);
                }}
                placeholder="••••••"
                placeholderTextColor="#8C7F77"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                style={[styles.champ, styles.saisieCode]}
                accessibilityLabel="Code reçu par SMS"
              />
              {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
              <BoutonPrincipal libelle="Se connecter" onPress={() => verifier.mutate()} chargement={verifier.isPending} desactive={code.length !== 6} />
              <Text style={styles.aide}>Données de démonstration : le code est {CODE_OTP_DEMO}.</Text>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: couleurs.ink },
  halo: { position: 'absolute', top: 90, alignSelf: 'center', width: 520, height: 520, borderRadius: 260, backgroundColor: 'rgba(242,106,27,0.16)' },
  marque: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 32 },
  nom: { fontFamily: polices.titre.extrabold, fontSize: 40, letterSpacing: -1.6, color: '#FFFFFF' },
  slogan: { fontFamily: polices.texte.regular, fontSize: 16, lineHeight: 24, color: '#D9CFC8', textAlign: 'center' },
  formulaire: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  libelle: { fontFamily: polices.texte.semibold, fontSize: 14, color: '#EFE8E2' },
  champ: { flexDirection: 'row', alignItems: 'center', height: 56, borderRadius: rayons.lg, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  indicatif: { fontFamily: polices.texte.semibold, fontSize: 16, color: '#FFFFFF', paddingHorizontal: 14 },
  saisie: { flex: 1, height: '100%', fontFamily: polices.texte.medium, fontSize: 17, color: '#FFFFFF', letterSpacing: 0.6 },
  saisieCode: { paddingHorizontal: 16, fontFamily: polices.titre.bold, fontSize: 24, letterSpacing: 10, color: '#FFFFFF', textAlign: 'center' },
  erreur: { fontFamily: polices.texte.medium, fontSize: 13, color: '#FCA5A5' },
  aide: { fontFamily: polices.texte.regular, fontSize: 12, color: '#B5A89F', textAlign: 'center' },
});
