import { BadRequestException, Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { transitionsDepuis } from '@gazexpress/business-rules';
import type { StatutCommande } from '@gazexpress/shared-types';
import { demandeTransitionSchema, statutCommande } from '@gazexpress/validation';
import { Utilisateur, type UtilisateurConnecte } from '../auth/decorateurs.js';
import { valider } from '../commun/valider.js';
import { CommandesService } from './commandes.service.js';

@Controller('commandes')
export class CommandesController {
  constructor(@Inject(CommandesService) private readonly service: CommandesService) {}

  /** Transitions possibles depuis un statut (utile aux apps pour afficher les bons boutons). */
  @Get('transitions/:statut')
  transitionsPossibles(@Param('statut') statut: string) {
    const parse = statutCommande.safeParse(statut);
    if (!parse.success) throw new BadRequestException(`Statut inconnu : ${statut}`);
    return transitionsDepuis(parse.data as StatutCommande).map(({ vers, acteurs, motifObligatoire, description }) => ({
      vers,
      acteurs,
      motifObligatoire,
      description,
    }));
  }

  /**
   * Changement de statut. L'acteur est le rôle de l'utilisateur connecté ;
   * la table des transitions décide s'il a le droit de faire ce changement.
   */
  @Post(':id/transitions')
  transitionner(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() corps: unknown,
    @Utilisateur() utilisateur: UtilisateurConnecte,
  ) {
    return this.service.transitionner(id, valider(demandeTransitionSchema, corps), utilisateur.role, utilisateur.id);
  }
}
