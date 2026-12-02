import { couleurs, rayons } from '@gazexpress/design-tokens';
import { STATUTS_EXCEPTION, STATUTS_NOMINAUX } from '@gazexpress/shared-types';

const modules = [
  { titre: 'Zones et tarifs', detail: 'Polygones, dépôts, grille tarifaire par zone' },
  { titre: 'Livreurs et KYC', detail: 'Validation des pièces, fonds de sécurité' },
  { titre: 'Litiges', detail: 'Arbitrage motivé, saisie de caution' },
  { titre: 'Retraits', detail: 'Validation, vérification du titulaire' },
  { titre: 'Journal comptable', detail: 'Écritures, réconciliation quotidienne' },
  { titre: 'Alertes', detail: 'Escalades des délais en cours' },
];

export function App() {
  return (
    <div style={{ minHeight: '100vh', background: couleurs.background, color: couleurs.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header style={{ background: couleurs.ink, color: '#fff', padding: '20px 32px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src="/logo.png" alt="" style={{ width: 18, height: 33, objectFit: 'contain' }} />
        <span style={{ fontFamily: 'Sora, sans-serif', fontSize: 22, fontWeight: 800, letterSpacing: '-0.03em' }}>
          Gaz<span style={{ color: couleurs.flame }}>Express</span>{' '}
          <span style={{ fontSize: 13, fontWeight: 600, color: '#F7C08A', letterSpacing: 0 }}>Admin</span>
        </span>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <h1 style={{ margin: 0, fontFamily: 'Sora, sans-serif', fontSize: 28, letterSpacing: '-0.03em' }}>Tableau de bord</h1>
        <p style={{ margin: 0, color: couleurs.inkMuted }}>
          Squelette initial. {STATUTS_NOMINAUX.length} statuts nominaux et {STATUTS_EXCEPTION.length} statuts d’exception
          sont partagés avec l’API et les apps.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {modules.map((m) => (
            <section
              key={m.titre}
              style={{
                flex: '1 1 300px',
                background: couleurs.surface,
                border: `1px solid ${couleurs.border}`,
                borderRadius: rayons.xl,
                padding: 20,
              }}
            >
              <h2 style={{ margin: '0 0 6px', fontFamily: 'Sora, sans-serif', fontSize: 17 }}>{m.titre}</h2>
              <p style={{ margin: 0, fontSize: 14, color: couleurs.inkMuted }}>{m.detail}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
