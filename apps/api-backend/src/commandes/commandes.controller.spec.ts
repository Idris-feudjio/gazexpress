import { BadRequestException } from '@nestjs/common';
import { CommandesController } from './commandes.controller.js';
import type { CommandesService } from './commandes.service.js';

describe('CommandesController', () => {
  const controller = new CommandesController({} as CommandesService);

  it('liste les sorties possibles du statut 1', () => {
    const vers = controller.transitionsPossibles('EN_ATTENTE_ATTRIBUTION').map((t) => t.vers);
    expect(vers).toEqual(['ASSIGNEE_LIVREUR', 'ANNULEE']);
  });

  it('refuse un statut inconnu', () => {
    expect(() => controller.transitionsPossibles('LIVREE')).toThrow(BadRequestException);
  });
});
