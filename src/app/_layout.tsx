import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { DarkTheme, DefaultTheme, type ErrorBoundaryProps, type Href, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { CrashScreen, useLastCrashReport } from '@/components/crash-screen';
import { DialogHost } from '@/components/dialog/dialog-host';
import { AppLockScreen } from '@/components/app-lock-screen';
import { restIcons } from '@/components/icons/live-turns';
import { PrintingWindow } from '@/components/printing-window';
import { RemotePrintCard } from '@/components/remote-print-card';
import { ThemeRippleHost } from '@/components/theme-ripple';
import { BrandFonts, Colors, currentScheme, themedStyles } from '@/constants/theme';
import { SectionFontFiles } from '@/constants/section-fonts';
import { SIGNED_IN_ROUTES } from '@/lib/app-routes';
import { installNavGuard, takeAfterLogin } from '@/lib/nav-guard';
import { useIncomingShares } from '@/lib/share-inbox';
import { SIGNED_OUT_ROUTES } from '@/lib/sync/core/app-gate';
import { useAppGate } from '@/lib/sync/manager';
import { notePage } from '@/lib/tools/visits';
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
  const gate = useAppGate();
  useEffect(() => {
    void startSyncSafely();
  }, []);
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    [BrandFonts.regular]: require('@/assets/fonts/Switzer-Regular.ttf'),
    [BrandFonts.medium]: require('@/assets/fonts/Switzer-Medium.ttf'),
    [BrandFonts.semibold]: require('@/assets/fonts/Switzer-Semibold.ttf'),
    [BrandFonts.bold]: require('@/assets/fonts/Switzer-Bold.ttf'),
    [BrandFonts.black]: require('@/assets/fonts/Switzer-Black.ttf'),
    ...SectionFontFiles,
  });

  // Bumped when the theme changes: every screen is rebuilt with the new colours.
  const [epoch, setEpoch] = useState(0);
  const [restorePath, setRestorePath] = useState<string>();
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    lastPath.current = pathname;
    void notePage(pathname);
  }, [pathname]);

  // A font that fails to load (corrupt install, low storage) falls back to system fonts instead of
  // leaving the user on the splash screen forever.
  // The saved sign-in is read first too (from this phone, no internet), so neither login nor Home flashes.
  if ((!fontsLoaded && !fontError) || gate === 'loading') {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root} onTouchStart={() => restIcons(1500)}>
      <AppStack key={epoch} open={gate === 'open'} restorePath={restorePath} />
      {epoch === 0 ? <AnimatedSplashOverlay /> : null}
      <ThemeRippleHost
        onSwitch={() => {
          setRestorePath(lastPath.current);
          setEpoch((value) => value + 1);
        }}
      />
      {/* Print from anywhere: a job sent from the website or another phone. Hidden unless Cloud is on. */}
      {gate === 'open' ? <RemotePrintCard /> : null}
      {gate === 'open' ? <PrintingWindow /> : null}
      {/* Last, so our pop-ups sit above every screen, the splash and the theme ripple. */}
      <DialogHost />
      {gate === 'open' ? <AppLockScreen /> : null}
    </GestureHandlerRootView>
  );
}

type ScreenOptions = ComponentProps<typeof Stack.Screen>['options'];

/** Screens that do not simply slide in from the right. */
const OPTIONS: Record<string, ScreenOptions> = {
  welcome: { animation: 'fade', gestureEnabled: false },
  preview: { animation: 'slide_from_bottom' },
  'photo-edit': { animation: 'fade_from_bottom', gestureEnabled: false },
  connect: { animation: 'slide_from_bottom' },
  share: { animation: 'slide_from_bottom' },
};

/**
 * The navigator and everything themed. Rebuilt (new key) on a theme change.
 *
 * Login is required (lib/sync/core/app-gate.ts). The guards decide which screens exist at all, so a deep link, a
 * shared file or a restored screen cannot get around the sign-in: while signed out a link to any other screen
 * does nothing, and signing in or out moves the stack to Home or to the first sign-in screen.
 */
function AppStack({ open, restorePath }: { open: boolean; restorePath?: string }) {
  useEffect(() => {
    const next = open ? takeAfterLogin() : null;
    if (!next) return;
    const id = setTimeout(() => router.push(next), 0);
    return () => clearTimeout(id);
  }, [open]);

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
            // The page under it moves along, like the phone's own apps; the page itself arrives complete (screen.tsx).
            animation: 'ios_from_right',
          }}>
          <Stack.Protected guard={!open}>
            {SIGNED_OUT_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} options={OPTIONS[name]} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={open}>
            {SIGNED_IN_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} options={OPTIONS[name]} />
            ))}
          </Stack.Protected>
        </Stack>
        {/* Not before login: a shared file waits in the native module until someone asks for it. */}
        {open ? <IncomingShares /> : null}
        {open ? <TappedReminder /> : null}
      </ThemeProvider>
    </>
  );
}

/** Opens the Share screen when WhatsApp (or any app) sends us a file. */
function IncomingShares() {
  useIncomingShares();
  return null;
}

/** A tap on the paper reminder opens that paper in the shop. */
function TappedReminder() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== 'string' || !url.startsWith('/store')) return;
    Notifications.clearLastNotificationResponse();
    const id = setTimeout(() => router.push(url as Href), 0);
    return () => clearTimeout(id);
  }, [response]);
  return null;
}

const styles = themedStyles(() =>
  StyleSheet.create({
  root: {
    flex: 1,
  },
})
);
