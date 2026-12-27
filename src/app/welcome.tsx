import { type Href, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { AuthShell } from '@/components/auth-scene/auth-shell';
import { GhostButton, SceneButton, sheetColors } from '@/components/auth-scene/scene-fields';
import { BrandFonts } from '@/constants/theme';
import { showError } from '@/lib/dialog';
import { syncController, useSync } from '@/lib/sync/manager';

function Choice({ icon, title, body, children }: { icon: AppIconName; title: string; body: string; children: React.ReactNode }) {
  const c = sheetColors();
  return (
    <View style={[styles.choice, { borderColor: c.line, backgroundColor: c.paper2 }]}>
      <View style={styles.choiceHead}>
        <View style={[styles.icon, { backgroundColor: c.paper }]}>
          <AppIcon name={icon} size={22} color={c.greenInk} />
        </View>
        <Text style={[styles.choiceTitle, { color: c.ink }]}>{title}</Text>
      </View>
      <Text style={[styles.choiceBody, { color: c.sub }]}>{body}</Text>
      {children}
    </View>
  );
}

/** Shown once, the first time the app opens: where should your data live? */
export default function WelcomeScreen() {
  const sync = useSync();
  const c = sheetColors();

  async function stayOffline() {
    try {
      await syncController().chooseOffline();
    } catch (error) {
      showError('Could not save your choice', error, 'Try again.');
      return;
    }
    // Opened over Home: go back to it instead of stacking a second one.
    if (router.canGoBack()) router.back();
    else router.replace('/' as Href);
  }

  return (
    <AuthShell title="Where should your data live?" subtitle="You can change this any time in Me › Storage & sync." back={false}>
      <Choice icon="phone-portrait" title="Keep everything on this phone" body="No account, nothing leaves your phone. Bills, designs and settings stay here. If you lose the phone, they are gone.">
        <GhostButton label="Use this phone only" onPress={() => void stayOffline()} />
      </Choice>
      <Choice
        icon="cloud"
        title="Sign in to sync across devices"
        body="Your bills, designs and settings are saved to your account and appear on the website and your other phones. The app keeps working without internet.">
        {sync.configured ? (
          <SceneButton label="Sign in or create account" onPress={() => router.push('/auth' as Href)} />
        ) : (
          <Text style={[styles.off, { color: c.sub }]}>Cloud sync is not set up yet.</Text>
        )}
      </Choice>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  choice: { marginTop: 16, padding: 16, borderRadius: 16, borderWidth: 1.5 },
  choiceHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { flex: 1, fontFamily: BrandFonts.bold, fontSize: 16.5 },
  choiceBody: { marginTop: 8, fontFamily: BrandFonts.regular, fontSize: 13.5, lineHeight: 19 },
  off: { marginTop: 12, fontFamily: BrandFonts.semibold, fontSize: 13.5 },
});
