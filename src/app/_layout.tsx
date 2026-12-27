import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { useEffect, useRef, useState } from 'react';
import { DarkTheme, DefaultTheme, type ErrorBoundaryProps, type Href, router, Stack, ThemeProvider, useNavigationContainerRef, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { CrashScreen, useLastCrashReport } from '@/components/crash-screen';
import { DialogHost } from '@/components/dialog/dialog-host';
import { RemotePrintCard } from '@/components/remote-print-card';
import { ThemeRippleHost } from '@/components/theme-ripple';
import { BrandFonts, Colors, currentScheme, themedStyles } from '@/constants/theme';
import { installNavGuard, setNavigationRef } from '@/lib/nav-guard';
import { useIncomingShares } from '@/lib/share-inbox';
import { useSync } from '@/lib/sync/manager';
import { startSyncSafely } from '@/lib/sync-startup';

SplashScreen.preventAutoHideAsync();
installNavGuard();

/** A screen that throws while drawing shows this instead of closing the app. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <CrashScreen error={error} retry={retry} />;
}

/** Navigation colours from the active palette (read when the stack is (re)built). */
function brandTheme() {
  const base = currentScheme() === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: Colors.light.primary,
      background: Colors.light.background,
      card: Colors.light.card,
      text: Colors.light.text,
      border: Colors.light.border,
    },
  };
}

export default function RootLayout() {
  useLastCrashReport();
  const navigation = useNavigationContainerRef();
  useEffect(() => {
    setNavigationRef(navigation);
    return () => setNavigationRef(null);
  }, [navigation]);
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    [BrandFonts.regular]: require('@/assets/fonts/Switzer-Regular.ttf'),
    [BrandFonts.medium]: require('@/assets/fonts/Switzer-Medium.ttf'),
    [BrandFonts.semibold]: require('@/assets/fonts/Switzer-Semibold.ttf'),
    [BrandFonts.bold]: require('@/assets/fonts/Switzer-Bold.ttf'),
    [BrandFonts.black]: require('@/assets/fonts/Switzer-Black.ttf'),
  });

  // Bumped when the theme changes: every screen is rebuilt with the new colours.
  const [epoch, setEpoch] = useState(0);
  const [restorePath, setRestorePath] = useState<string>();
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    lastPath.current = pathname;
  }, [pathname]);

  // A font that fails to load (corrupt install, low storage) falls back to system fonts instead of
  // leaving the user on the splash screen forever.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <AppStack key={epoch} restorePath={restorePath} />
      {epoch === 0 ? <AnimatedSplashOverlay /> : null}
      <ThemeRippleHost
        onSwitch={() => {
          setRestorePath(lastPath.current);
          setEpoch((value) => value + 1);
        }}
      />
      {/* Print from anywhere: a job sent from the website or another phone. Hidden unless Cloud is on. */}
      <RemotePrintCard />
      {/* Last, so our pop-ups sit above every screen, the splash and the theme ripple. */}
      <DialogHost />
    </GestureHandlerRootView>
  );
}

/** The navigator and everything themed. Rebuilt (new key) on a theme change. */
function AppStack({ restorePath }: { restorePath?: string }) {
  const sync = useSync();
  useEffect(() => {
    void startSyncSafely();
  }, []);
  // First run: ask where the data should live (only when cloud sync is available).
  const needsWelcome = sync.ready && sync.configured && !sync.chosen;
  useEffect(() => {
    if (needsWelcome) {
      const id = setTimeout(() => router.push('/welcome' as Href), 0);
      return () => clearTimeout(id);
    }
  }, [needsWelcome]);

  useEffect(() => {
    // Come back to the screen the theme was changed on.
    if (restorePath && restorePath !== '/') {
      const id = setTimeout(() => router.navigate(restorePath as Href), 0);
      return () => clearTimeout(id);
    }
  }, [restorePath]);

  return (
    <>
      <ThemeProvider value={brandTheme()}>
        <StatusBar style={currentScheme() === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            // Screens draw their own glass header with a back button (components/screen.tsx).
            headerShown: false,
            contentStyle: { backgroundColor: Colors.light.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="preview" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="tattoo/[id]" />
          <Stack.Screen name="browser" />
          <Stack.Screen name="connect" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="account" />
          <Stack.Screen name="create" />
          <Stack.Screen name="construction" />
          <Stack.Screen name="invoice" />
          <Stack.Screen name="templates" />
          <Stack.Screen name="labels" />
          <Stack.Screen name="tattoo/stencil" />
          <Stack.Screen name="extract" />
          <Stack.Screen name="scan" />
          <Stack.Screen name="paper" />
          <Stack.Screen name="id-photos" />
          <Stack.Screen name="collage" />
          <Stack.Screen name="poster" />
          <Stack.Screen name="use-cases" />
          <Stack.Screen name="share" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="bills/index" />
          <Stack.Screen name="bills/edit" />
          <Stack.Screen name="bills/[id]" />
          <Stack.Screen name="bills/business" />
          <Stack.Screen name="ai" />
          <Stack.Screen name="shop/index" />
          <Stack.Screen name="shop/price-tags" />
          <Stack.Screen name="shop/signs" />
          <Stack.Screen name="shop/upi" />
          <Stack.Screen name="biodata" />
          <Stack.Screen name="resume" />
          <Stack.Screen name="office/index" />
          <Stack.Screen name="office/rent-receipt" />
          <Stack.Screen name="office/salary-slip" />
          <Stack.Screen name="office/certificate" />
          <Stack.Screen name="office/visiting-card" />
          <Stack.Screen name="cards" />
          <Stack.Screen name="kids/index" />
          <Stack.Screen name="kids/colouring" />
          <Stack.Screen name="kids/stickers" />
          <Stack.Screen name="kids/charts" />
          <Stack.Screen name="kids/[id]" />
          <Stack.Screen name="study/index" />
          <Stack.Screen name="study/[id]" />
          <Stack.Screen name="agreements/index" />
          <Stack.Screen name="agreements/[doc]" />
          <Stack.Screen name="store/index" />
          <Stack.Screen name="store/[id]" />
          <Stack.Screen name="store/cart" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        <IncomingShares />
      </ThemeProvider>
    </>
  );
}

/** Opens the Share screen when WhatsApp (or any app) sends us a file. */
function IncomingShares() {
  useIncomingShares();
  return null;
}

const styles = themedStyles(() =>
  StyleSheet.create({
  root: {
    flex: 1,
  },
})
);
