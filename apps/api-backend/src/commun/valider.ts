import { BadRequestException } from '@nestjs/common';
import type { z } from 'zod';

/** Valide un corps de requête avec un schéma partagé ; 400 avec le détail des erreurs sinon. */
export function valider<S extends z.ZodType>(schema: S, corps: unknown): z.output<S> {
  const resultat = schema.safeParse(corps);
  if (!resultat.success) throw new BadRequestException(resultat.error.issues);
  return resultat.data;
}
