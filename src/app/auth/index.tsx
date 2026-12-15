import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorText, goNext, useAction } from '@/components/auth-ui';
import { Field } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openGoogle, syncController, useSync } from '@/lib/sync/manager';

export default function SignInScreen() {
  const sync = useSync();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const controller = syncController();

  // Leaving without finishing must not leave the app half signed in.
  useFocusEffect(
    useCallback(
      () => () => {
        void controller.cancelAuth();
      },
      [controller],
    ),
  );

  if (!sync.configured) {
    return (
      <Screen title="Sign in" tabBar={false}>
        <ThemedText type="small" themeColor="textSecondary">
          Cloud sync is not set up yet. The app keeps working on this phone.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen title="Sign in" subtitle="Sync your bills, designs and settings." tabBar={false}>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      <ErrorText message={error} />
      <PrimaryButton
        label={busy ? 'Signing in…' : 'Sign in'}
        disabled={busy || !email.trim() || !password}
        onPress={() => void run(async () => goNext(await controller.signIn(email, password)))}
      />
      {sync.google ? (
        <PrimaryButton
        label="Continue with Google"
        icon="logo-google"
        variant="secondary"
        disabled={busy}
        onPress={() => void run(async () => goNext(await controller.signInWithGoogle(openGoogle)))}
      />
      ) : null}
      <PrimaryButton label="Use my phone number" icon="call" variant="secondary" disabled={busy} onPress={() => router.push('/auth/phone' as Href)} />
      {sync.devUser ? (
        <PrimaryButton
          label={`Developer sign-in (${sync.devUser})`}
          variant="ghost"
          disabled={busy}
          onPress={() => void run(async () => goNext(await controller.signInDevelopment()))}
        />
      ) : null}
      <View style={styles.links}>
        <Pressable onPress={() => router.push('/auth/forgot' as Href)} accessibilityRole="link">
          <ThemedText type="smallBold" themeColor="primaryDark">
            Forgot password?
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => router.push('/auth/sign-up' as Href)} accessibilityRole="link">
          <ThemedText type="smallBold" themeColor="primaryDark">
            Create account
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    links: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: Spacing.two, borderTopColor: Colors.light.border },
  }),
);
