import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { couleurs } from '../theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [clientRequetes] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 2, staleTime: 30_000 } } }),
  );
  const [policesChargees] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
  });

  useEffect(() => {
    if (policesChargees) SplashScreen.hideAsync();
  }, [policesChargees]);

  if (!policesChargees) return null;

  return (
    <QueryClientProvider client={clientRequetes}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.background } }}>
        <Stack.Screen name="connexion" options={{ animation: 'fade' }} />
        <Stack.Screen name="commande/[id]/merci" options={{ gestureEnabled: false }} />
      </Stack>
    </QueryClientProvider>
  );
}
