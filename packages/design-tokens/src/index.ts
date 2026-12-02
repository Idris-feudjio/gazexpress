/**
 * Thème « Braise » de GazExpress, repris de la planche « Système de design »
 * du canevas de maquettes. Source unique des couleurs, rayons, espacements et polices.
 */

export const couleurs = {
  primary: '#C93A0E',
  primaryPressed: '#A62E0A',
  primaryText: '#9A2F0B',
  primarySoft: '#FFF0E6',
  flame: '#F26A1B',
  amber: '#F59E0B',
  ink: '#1C1512',
  inkMuted: '#6B5F58',
  border: '#EDE5DE',
  control: '#9C8E85',
  background: '#FBF7F3',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EDE8',
  success: '#15803D',
  successText: '#166534',
  successSoft: '#DCFCE7',
  danger: '#B91C1C',
  dangerText: '#7F1D1D',
  dangerSoft: '#FDF0EE',
  warningSoft: '#FEF3C7',
  warningText: '#78350F',
} as const;

export const rayons = { sm: 12, md: 14, lg: 16, xl: 20, xxl: 24, pill: 999 } as const;

/** Pas de 4 ; marges latérales des écrans : 20. */
export const espacements = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32 } as const;

/** Zone tactile minimale (pt). */
export const toucheMin = 44;

/**
 * Polices : une famille par graisse (Android ignore fontWeight sur les polices chargées).
 * Noms tels qu'exportés par @expo-google-fonts/sora et @expo-google-fonts/inter.
 */
export const polices = {
  titre: { semibold: 'Sora_600SemiBold', bold: 'Sora_700Bold', extrabold: 'Sora_800ExtraBold' },
  texte: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' },
} as const;

export const typo = {
  titreEcran: { size: 28, letterSpacing: -0.84 },
  titreSection: { size: 22, letterSpacing: -0.44 },
  titreCarte: { size: 16 },
  texte: { size: 15 },
  legende: { size: 12 },
} as const;

/** Preset à fusionner dans un `tailwind.config` (NativeWind ou web). */
export const tailwindPreset = {
  theme: {
    extend: {
      colors: couleurs,
      borderRadius: Object.fromEntries(Object.entries(rayons).map(([k, v]) => [k, `${v}px`])),
      fontFamily: {
        sora: ['Sora', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
    },
  },
} as const;
