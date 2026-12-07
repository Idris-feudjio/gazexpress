import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { useSession } from '../../store/session';
import { couleurs, polices } from '../../theme';

export default function OngletsLayout() {
  const utilisateur = useSession((s) => s.utilisateur);
  if (!utilisateur) return <Redirect href="/connexion" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: couleurs.primary,
        tabBarInactiveTintColor: couleurs.inkMuted,
        tabBarStyle: { backgroundColor: couleurs.surface, borderTopColor: couleurs.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: polices.texte.semibold, fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="accueil"
        options={{
          title: 'Commander',
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'flame' : 'flame-outline'} size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="commandes"
        options={{
          title: 'Commandes',
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="compte"
        options={{
          title: 'Compte',
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'person' : 'person-outline'} size={22} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
