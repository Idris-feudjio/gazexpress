import { BadRequestException, Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { transitionsDepuis } from '@gazexpress/business-rules';
import { Acteur, StatutCommande } from '@gazexpress/shared-types';
import { demandeTransitionSchema, statutCommande } from '@gazexpress/validation';
import { CommandesService } from './commandes.service.js';

@Controller('commandes')
export class CommandesController {
  constructor(private readonly service: CommandesService) {}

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
   * Changement de statut.
   * Provisoire : l'acteur est lu dans l'en-tête `x-acteur` en attendant l'authentification JWT.
   */
  @Post(':id/transitions')
  transitionner(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() corps: unknown,
    @Headers('x-acteur') acteurBrut?: string,
  ) {
    const demande = demandeTransitionSchema.safeParse(corps);
    if (!demande.success) throw new BadRequestException(demande.error.issues);
    const acteurs = Object.values(Acteur) as string[];
    if (!acteurBrut || !acteurs.includes(acteurBrut)) {
      throw new BadRequestException(`En-tête x-acteur attendu parmi : ${acteurs.join(', ')}`);
    }
    return this.service.transitionner(id, demande.data, acteurBrut as Acteur);
  }
}
