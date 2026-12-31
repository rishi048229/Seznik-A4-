import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type AppIconName } from '@/components/app-icon';
import { AuthShell } from '@/components/auth-scene/auth-shell';
import { GhostButton, SceneButton, SceneNote, sheetColors } from '@/components/auth-scene/scene-fields';
import { NO_SERVER } from '@/components/auth-ui';
import { StoryIcon } from '@/components/story-icon';
import { BrandFonts } from '@/constants/theme';
import { syncController, useSync } from '@/lib/sync/manager';

const POINTS: { icon: AppIconName; title: string; body: string }[] = [
  { icon: 'person-circle', title: 'A free account', body: 'Sign in once with internet. After that the app opens and prints offline.' },
  { icon: 'phone-portrait', title: 'Your work stays on this phone', body: 'Bills, designs and photos are not uploaded. Anything already here is kept.' },
  { icon: 'cloud', title: 'Professional adds your other devices', body: 'See your work on the website and your other phones when you get Professional.' },
];

/** The first screen while nobody is signed in: an account is needed to use the app. */
export default function WelcomeScreen() {
  const { configured } = useSync();
  const c = sheetColors();

  // Back here from a half-finished sign-in: forget it.
  useFocusEffect(
    useCallback(() => {
      void syncController().cancelAuth();
    }, []),
  );

  return (
    <AuthShell title="Welcome to Seznik A4" subtitle="Sign in or create an account to start." back={false}>
      <View style={styles.points}>
        {POINTS.map((point) => (
          <View key={point.title} style={styles.point}>
            <View style={styles.icon}>
              <StoryIcon name={point.icon} size={34} />
            </View>
            <View style={styles.text}>
              <Text style={[styles.title, { color: c.ink }]}>{point.title}</Text>
              <Text style={[styles.body, { color: c.sub }]}>{point.body}</Text>
            </View>
          </View>
        ))}
      </View>
      {configured ? (
        <>
          <SceneButton label="Sign in" onPress={() => router.push('/auth' as Href)} />
          <GhostButton label="Create account" onPress={() => router.push('/auth/sign-up' as Href)} />
        </>
      ) : (
        <SceneNote>{NO_SERVER}</SceneNote>
      )}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  points: { marginTop: 20, gap: 16 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: BrandFonts.bold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: BrandFonts.regular, fontSize: 13.5, lineHeight: 19 },
});
