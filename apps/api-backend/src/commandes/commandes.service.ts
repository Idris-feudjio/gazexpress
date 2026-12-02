import { ConflictException, Inject, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { verifierTransition } from '@gazexpress/business-rules';
import type { Acteur, StatutCommande } from '@gazexpress/shared-types';
import type { DemandeTransition } from '@gazexpress/validation';
import { DB, type Db } from '../db/db.module.js';
import { commandeTransitions, commandes } from '../db/schema.js';

@Injectable()
export class CommandesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Fait passer une commande d'un statut à un autre.
   * - vérifie la transition dans la table partagée (@gazexpress/business-rules) ;
   * - met à jour seulement si le statut n'a pas changé entre-temps (concurrence) ;
   * - écrit l'historique dans la même transaction.
   */
  async transitionner(commandeId: string, demande: DemandeTransition, acteur: Acteur, acteurUserId?: string) {
    return this.db.transaction(async (tx) => {
      const [commande] = await tx
        .select({ statut: commandes.statut })
        .from(commandes)
        .where(eq(commandes.id, commandeId));
      if (!commande) throw new NotFoundException('Commande introuvable');

      const de = commande.statut as StatutCommande;
      const verdict = verifierTransition(de, demande.vers, acteur, demande.motif);
      if (!verdict.ok) throw new UnprocessableEntityException({ refus: verdict.refus, de, vers: demande.vers });

      const misesAJour = await tx
        .update(commandes)
        .set({ statut: demande.vers, motifException: demande.motif ?? null, majLe: new Date() })
        .where(and(eq(commandes.id, commandeId), eq(commandes.statut, de)))
        .returning({ id: commandes.id });
      if (misesAJour.length === 0) throw new ConflictException('La commande a changé de statut entre-temps');

      await tx.insert(commandeTransitions).values({
        commandeId,
        de,
        vers: demande.vers,
        acteur,
        acteurUserId: acteurUserId ?? null,
        position: demande.position ? { x: demande.position.lng, y: demande.position.lat } : null,
        motif: demande.motif ?? null,
      });

      return { commandeId, de, vers: demande.vers };
    });
  }
}
