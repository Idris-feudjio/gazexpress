import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Sora_700Bold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { couleurs } from '@gazexpress/design-tokens';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [policesChargees] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Sora_700Bold,
    Sora_800ExtraBold,
  });

  useEffect(() => {
    if (policesChargees) SplashScreen.hideAsync();
  }, [policesChargees]);

  if (!policesChargees) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.background } }} />
    </>
  );
}
