import { Redirect } from 'expo-router';
import { useSession } from '../store/session';

/** Aiguillage : connexion si pas de session, sinon accueil. */
export default function Entree() {
  const utilisateur = useSession((s) => s.utilisateur);
  return <Redirect href={utilisateur ? '/accueil' : '/connexion'} />;
}
