import { SanteController } from './sante.controller.js';

describe('SanteController', () => {
  it('répond ok et connaît les 12 statuts de commande', () => {
    expect(new SanteController().verifier()).toEqual({
      service: 'gazexpress-api',
      statut: 'ok',
      statutsCommande: 12,
    });
  });
});
