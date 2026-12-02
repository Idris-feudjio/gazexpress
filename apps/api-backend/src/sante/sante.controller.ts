import { Controller, Get } from '@nestjs/common';
import { StatutCommande } from '@gazexpress/shared-types';
import { Publique } from '../auth/decorateurs.js';

@Publique()
@Controller('sante')
export class SanteController {
  @Get()
  verifier() {
    return {
      service: 'gazexpress-api',
      statut: 'ok',
      statutsCommande: Object.keys(StatutCommande).length,
    };
  }
}
