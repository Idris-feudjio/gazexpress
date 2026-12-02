import { z } from 'zod';
import {
  EspaceApp,
  FORMATS_KG,
  ModePaiement,
  Operateur,
  StatutCommande,
  TypeOperation,
} from '@gazexpress/shared-types';

/**
 * Schémas Zod partagés : formulaires des apps et DTO de l'API utilisent les mêmes règles.
 */

/** Numéro camerounais : 9 chiffres commençant par 6, avec ou sans +237 et espaces. Normalisé en +2376XXXXXXXX. */
export const telephoneCameroun = z
  .string()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .transform((v) => (v.startsWith('+237') ? v.slice(4) : v.startsWith('00237') ? v.slice(5) : v))
  .pipe(z.string().regex(/^6\d{8}$/, 'Numéro camerounais attendu : 9 chiffres commençant par 6'))
  .transform((v) => `+237${v}`);

export const montantFcfa = z.number().int('Montant entier attendu (FCFA)').nonnegative();

export const repereVisuel = z
  .string()
  .trim()
  .min(5, 'Décrivez un repère visible (ex. « Portail noir après la pharmacie »)')
  .max(200);

export const pointGps = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const statutCommande = z.enum(Object.values(StatutCommande) as [StatutCommande, ...StatutCommande[]]);

export const creerCommandeSchema = z
  .object({
    adresseId: z.uuid(),
    marque: z.string().trim().min(1),
    format: z.union(FORMATS_KG.map((f) => z.literal(f)) as [z.ZodLiteral<6>, z.ZodLiteral<12.5>, z.ZodLiteral<35>]),
    typeOperation: z.enum([TypeOperation.ECHANGE, TypeOperation.CONSIGNE]),
    modePaiement: z.enum([ModePaiement.MOBILE_MONEY, ModePaiement.ESPECES]),
    operateur: z.enum([Operateur.ORANGE_MONEY, Operateur.MTN_MOMO]).optional(),
    /** Prérempli avec le numéro du compte, modifiable. */
    numeroPaiement: telephoneCameroun.optional(),
    cleIdempotence: z.uuid(),
  })
  .superRefine((v, ctx) => {
    if (v.modePaiement === ModePaiement.MOBILE_MONEY) {
      if (!v.operateur) ctx.addIssue({ code: 'custom', path: ['operateur'], message: 'Choisissez Orange Money ou MTN MoMo' });
      if (!v.numeroPaiement) ctx.addIssue({ code: 'custom', path: ['numeroPaiement'], message: 'Numéro de paiement requis' });
    }
  });
export type CreerCommande = z.infer<typeof creerCommandeSchema>;

export const demandeTransitionSchema = z.object({
  vers: statutCommande,
  motif: z.string().trim().max(500).optional(),
  position: pointGps.optional(),
  cleIdempotence: z.uuid(),
});
export type DemandeTransition = z.infer<typeof demandeTransitionSchema>;

export const demandeRetraitSchema = z.object({
  montant: montantFcfa.min(100),
  operateur: z.enum([Operateur.ORANGE_MONEY, Operateur.MTN_MOMO]),
  numero: telephoneCameroun,
  cleIdempotence: z.uuid(),
});
export type DemandeRetrait = z.infer<typeof demandeRetraitSchema>;

// ---------------------------------------------------------------------------
// Authentification par OTP
// ---------------------------------------------------------------------------

export const espaceApp = z.enum(Object.values(EspaceApp) as [EspaceApp, ...EspaceApp[]]);

/** Code OTP : exactement 6 chiffres (espaces tolérés à la saisie). */
export const codeOtp = z
  .string()
  .transform((v) => v.replace(/\s/g, ''))
  .pipe(z.string().regex(/^\d{6}$/, 'Le code contient 6 chiffres'));

export const demandeOtpSchema = z.object({
  telephone: telephoneCameroun,
  espace: espaceApp,
});
export type DemandeOtp = z.infer<typeof demandeOtpSchema>;

export const verificationOtpSchema = z.object({
  telephone: telephoneCameroun,
  espace: espaceApp,
  code: codeOtp,
});
export type VerificationOtp = z.infer<typeof verificationOtpSchema>;

export const rafraichissementSchema = z.object({
  jetonRenouvellement: z.string().min(1),
});
export type Rafraichissement = z.infer<typeof rafraichissementSchema>;
