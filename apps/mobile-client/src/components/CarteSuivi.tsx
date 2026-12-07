import { useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { couleurs } from '../theme';

/**
 * Carte stylisée du suivi (données fictives).
 * À remplacer par react-native-maps + position GPS réelle du livreur.
 * `progression` va de 0 (dépôt) à 1 (chez le client).
 */
export function CarteSuivi({ hauteur = 330, progression }: { hauteur?: number; progression: number }) {
  const { width } = useWindowDimensions();
  const l = Math.min(width, 480);
  const x = (v: number) => (v / 390) * l;
  // Itinéraire : dépôt (75,296) → (75,153) → (204,153) → (204,296) → client (320,296)
  const points: [number, number][] = [
    [75, 296],
    [75, 153],
    [204, 153],
    [204, 296],
    [320, 296],
  ];
  const segments = points.slice(1).map((p, i) => Math.abs(p[0] - points[i]![0]) + Math.abs(p[1] - points[i]![1]));
  const total = segments.reduce((a, b) => a + b, 0);
  let reste = Math.max(0, Math.min(1, progression)) * total;
  let pos = points[0]!;
  for (let i = 0; i < segments.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!];
    if (reste <= segments[i]!) {
      const t = segments[i] ? reste / segments[i]! : 0;
      pos = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      break;
    }
    reste -= segments[i]!;
    pos = b;
  }
  const chemin = `M${points.map((p) => `${x(p[0])} ${p[1]}`).join(' L')}`;

  return (
    <Svg width={l} height={hauteur} viewBox={`0 0 ${l} 360`} preserveAspectRatio="xMidYMid slice" accessibilityLabel="Carte du trajet du livreur">
      <Rect width={l} height={360} fill="#F1EAE2" />
      <Rect x={x(16)} y={60} width={x(118)} height={78} rx={12} fill="#E8DFD5" />
      <Rect x={x(158)} y={40} width={x(92)} height={120} rx={12} fill="#E8DFD5" />
      <Rect x={x(274)} y={70} width={x(104)} height={80} rx={12} fill="#DFE6D6" />
      <Rect x={x(16)} y={168} width={x(118)} height={110} rx={12} fill="#E8DFD5" />
      <Rect x={x(274)} y={178} width={x(104)} height={110} rx={12} fill="#E8DFD5" />
      <Rect x={x(158)} y={190} width={x(92)} height={150} rx={12} fill="#DFE6D6" />
      <Path d={`M0 153 H${l} M${x(146)} 0 V360 M${x(262)} 0 V360 M0 296 H${l}`} stroke="#FFFFFF" strokeWidth={14} />
      <Path d={chemin} stroke={couleurs.primary} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 10" opacity={0.6} />
      <Circle cx={x(75)} cy={296} r={8} fill="#FFFFFF" stroke={couleurs.inkMuted} strokeWidth={3} />
      <Circle cx={x(320)} cy={296} r={13} fill={couleurs.ink} stroke="#FFFFFF" strokeWidth={3.5} />
      <Circle cx={x(pos[0])} cy={pos[1]} r={22} fill={couleurs.flame} opacity={0.18} />
      <Circle cx={x(pos[0])} cy={pos[1]} r={11} fill={couleurs.primary} stroke="#FFFFFF" strokeWidth={3.5} />
    </Svg>
  );
}
