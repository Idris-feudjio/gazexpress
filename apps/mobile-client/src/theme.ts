import { couleurs, polices, rayons, toucheMin } from '@gazexpress/design-tokens';
import { StyleSheet } from 'react-native';

export { couleurs, polices, rayons, toucheMin };

/** Styles de texte du thème Braise (Sora pour les titres et montants, Inter pour le texte). */
export const typo = StyleSheet.create({
  titreEcran: { fontFamily: polices.titre.bold, fontSize: 28, letterSpacing: -0.84, color: couleurs.ink },
  titreSection: { fontFamily: polices.titre.bold, fontSize: 20, letterSpacing: -0.4, color: couleurs.ink },
  titreCarte: { fontFamily: polices.titre.bold, fontSize: 16, color: couleurs.ink },
  montant: { fontFamily: polices.titre.bold, fontSize: 18, color: couleurs.ink },
  corps: { fontFamily: polices.texte.regular, fontSize: 15, lineHeight: 21, color: couleurs.ink },
  corpsFort: { fontFamily: polices.texte.semibold, fontSize: 15, color: couleurs.ink },
  aide: { fontFamily: polices.texte.regular, fontSize: 13, lineHeight: 19, color: couleurs.inkMuted },
  legende: { fontFamily: polices.texte.regular, fontSize: 12, lineHeight: 17, color: couleurs.inkMuted },
  surtitre: {
    fontFamily: polices.texte.semibold,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: couleurs.inkMuted,
  },
});

export const ombreCarte = {
  shadowColor: couleurs.ink,
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 6,
} as const;
