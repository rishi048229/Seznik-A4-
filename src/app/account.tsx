import { type Href, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { Alert, choose, confirm, showError, toast } from '@/lib/dialog';
import { ErrorText, useAction } from '@/components/auth-ui';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SyncBanner } from '@/components/sync-banner';
import { ThemedText } from '@/components/themed-text';
import { Spacing, themedStyles } from '@/constants/theme';
import { saveToPhone } from '@/lib/extract/save';
import { isPaid, PLAN_NAMES } from '@/lib/plan';
import { LEGAL_PAGES } from '@/lib/help';
import { cloudHost, websiteUrl } from '@/lib/sync/config';
import { exportLocalData, removeLocalData } from '@/lib/sync/local-data';
import type { MeResponse } from '@/lib/sync/core/types';
import { describeSync, syncController, useSync } from '@/lib/sync/manager';

function megabytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function AccountScreen() {
  const sync = useSync();
  const controller = syncController();
  const { busy, error, run } = useAction();
  const [me, setMe] = useState<MeResponse | null>(null);
  // The free plan works on this phone only: nothing on this screen may speak of syncing, or show a cloud error.
  const synced = isPaid(sync.user?.plan);
  // Plus has ended: this phone works like Free, and the account still holds what was synced before.
  const ended = (!synced && me?.planStatus === 'lapsed') || sync.sync.readOnly;
  const signedOut = sync.sync.status === 'signed-out';
  const host = cloudHost();
  const site = websiteUrl();

  useFocusEffect(
    useCallback(() => {
      controller.me().then(setMe, () => setMe(null));
    }, [controller]),
  );

  async function exportData() {
    // The account holds nothing on the free plan: export what is on this phone.
    const inCloud = synced && sync.sync.status !== 'plan-required' && !signedOut;
    const items = inCloud ? await controller.exportAll() : await exportLocalData();
    const ok = await saveToPhone('a4-print-my-data.json', 'application/json', JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2));
    if (ok) Alert.alert('Saved', `${items.length} items saved in ${ok}. Photos are not inside the file.`);
  }

  /** Plus has ended: what the account still holds (this phone may not have all of it). */
  async function exportAccount() {
    const items = await controller.exportAll();
    const ok = await saveToPhone('a4-print-my-account.json', 'application/json', JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2));
    if (ok) Alert.alert('Saved', `${items.length} items from your account saved in ${ok}. Photos are not inside the file.`);
  }

  function showFailures() {
    const list = controller.failures();
    const lines = list.slice(0, 12).map((f) => `• ${f.title || 'Untitled'} (${f.collection === 'designs' ? 'design' : f.collection}): ${f.reason}`);
    if (list.length > 12) lines.push(`…and ${list.length - 12} more`);
    Alert.alert('Items that could not be synced', `${lines.join('\n')}\n\nThey stay on this phone. Edit one to try again.`);
  }

  function signOut() {
    void (async () => {
      const pick = await choose<'keep' | 'remove'>({
        title: 'Sign out?',
        message: 'The app needs an account, so you will have to sign in again to use it. Signing in needs the internet.',
        options: [
          { value: 'keep', label: 'Keep my work on this phone', hint: 'It is here when you sign in again', icon: 'phone-portrait' },
          { value: 'remove', label: 'Also remove it from this phone', hint: 'For a shared or shop phone', icon: 'trash' },
        ],
      });
      if (pick === 'keep') void run(() => controller.signOut());
      if (pick !== 'remove') return;
      // Unknown counts as "some": never promise a cloud copy that may not exist.
      const unsent = await controller.countUnsent().catch(() => -1);
      const sure = await confirm({
        title: 'Remove your data from this phone?',
        message: `Bills, customers, designs, photos, signatures and print history are erased from this phone. ${
          unsent === 0
            ? 'Your account keeps what was synced. Print history, large prints and saved details that are only on this phone are lost.'
            : `${unsent > 0 ? unsent : 'Some'} ${unsent === 1 ? 'document or design is' : 'documents or designs are'} not in your account and would be lost for good.`
        }`,
        confirmLabel: 'Sign out and remove',
        cancelLabel: 'Cancel',
        tone: 'danger',
      });
      if (!sure) return;
      void run(async () => {
        await controller.signOut();
        try {
          await removeLocalData();
          await controller.forgetLastAccount();
          toast({ message: 'Signed out. Your data was removed from this phone.', tone: 'success' });
        } catch (cause) {
          showError('Could not remove everything', cause, 'You are signed out, but some data may still be on this phone.');
        }
      });
    })();
  }

  function signOutEverywhere() {
    void (async () => {
      const ok = await confirm({
        title: 'Sign out everywhere?',
        message: 'Every phone, tablet and browser signed in to this account is signed out, including this one. Your data stays in your account and on this phone.',
        confirmLabel: 'Sign out everywhere',
        cancelLabel: 'Cancel',
        tone: 'danger',
      });
      if (ok) void run(() => controller.signOutEverywhere());
    })();
  }

  function deleteAccount() {
    void (async () => {
      const first = await confirm({
        title: 'Delete your account?',
        message: 'Your cloud data and account are erased for good. This phone keeps its copy.',
        confirmLabel: 'Continue',
        cancelLabel: 'Keep my account',
        tone: 'danger',
      });
      if (!first) return;
      // The next screen asks for the password (or a code), so a borrowed unlocked phone cannot delete the account.
      router.push('/auth/delete-account' as Href);
    })();
  }

  return (
    <Screen title="Storage & sync" subtitle="Where your work is kept." tabBar={false}>
      <SyncBanner />

      <GlassCard radius={22} style={styles.card}>
        <ThemedText type="subheading">{synced && !sync.syncOff ? 'Cloud sync is on' : 'On this phone only'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {synced && sync.syncOff
            ? 'Sync is off. New work stays on this phone. Turn sync on and it goes to your account and your other devices.'
            : synced
            ? 'Your work is saved to your account and shows on the website and your other devices.'
            : 'Professional shows your work on your other devices and the website. On Starter everything stays here and works without internet.'}
        </ThemedText>
        <View style={styles.lines}>
          <ThemedText type="smallBold">{sync.user?.email ?? sync.user?.phone ?? 'Signed in'}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {synced && me && me.planStatus !== 'free'
              ? `${PLAN_NAMES[me.plan]} · ${me.usage.items} ${me.usage.items === 1 ? 'item' : 'items'} · ${megabytes(me.usage.bytes)} of ${megabytes(me.usage.quotaBytes)} used`
              : PLAN_NAMES[sync.user?.plan ?? 'free']}
          </ThemedText>
          {synced ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {describeSync(sync)}
              {sync.sync.pending > 0 ? ` · ${sync.sync.pending} waiting` : ''}
            </ThemedText>
          ) : null}
          {__DEV__ && synced && host ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Connected to {host}
            </ThemedText>
          ) : null}
          {synced && sync.sync.rejected > 0 ? (
            <ThemedText type="small" themeColor="primaryDark" onPress={showFailures} accessibilityRole="button" style={styles.details}>
              {sync.sync.rejected} {sync.sync.rejected === 1 ? 'item' : 'items'} could not be synced · Details
            </ThemedText>
          ) : null}
        </View>
        {synced && !signedOut ? (
          <PrimaryButton label={sync.syncOff ? 'Turn sync on' : 'Work offline: turn sync off'} icon={sync.syncOff ? 'cloud' : 'cloud-offline'} variant={sync.syncOff ? undefined : 'secondary'} disabled={busy} onPress={() => void run(() => controller.setSyncOn(sync.syncOff))} />
        ) : null}
        {synced ? null : (
          <PrimaryButton label="See Professional" icon="star" onPress={() => router.push('/plus' as Href)} />
        )}
      </GlassCard>

      {ended ? (
        <GlassCard radius={22} style={styles.card}>
          <ThemedText type="smallBold">Your plan has ended</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Everything keeps working on this phone, and nothing here is removed. New changes stay here only. What you synced before is still in your account and can be downloaded.
          </ThemedText>
          <PrimaryButton label="Download what is in my account" icon="download" variant="secondary" disabled={busy} onPress={() => void run(exportAccount)} />
        </GlassCard>
      ) : null}

      {sync.otherData ? (
        <GlassCard radius={22} style={styles.card}>
          <ThemedText type="smallBold">Work from another account is on this phone</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            It stays on this phone and is not added to your account unless you say it is yours.
          </ThemedText>
          <PrimaryButton label="Choose what to do" variant="secondary" onPress={() => router.push('/auth/upload' as Href)} />
        </GlassCard>
      ) : null}

      <ErrorText message={error ?? (synced ? sync.sync.error : null)} />

      {signedOut ? (
        <PrimaryButton label="Sign in again" icon="log-in" disabled={busy} onPress={() => void run(() => controller.signInAgain())} />
      ) : synced && !sync.syncOff ? (
        <PrimaryButton label={sync.sync.status === 'syncing' ? 'Syncing…' : 'Sync now'} icon="sync" live={sync.sync.status === 'syncing'} disabled={busy || sync.sync.status === 'syncing'} onPress={() => void run(() => controller.syncNow({ manual: true }))} />
      ) : null}

      <View style={styles.stack}>
        <PrimaryButton label="Export my data" icon="download" variant="secondary" disabled={busy} onPress={() => void run(exportData)} />
        <PrimaryButton label="My devices" icon="phone-portrait" variant="secondary" disabled={busy} onPress={() => router.push('/auth/devices' as Href)} />
        <PrimaryButton label="Change password" icon="lock-closed" variant="secondary" disabled={busy} onPress={() => router.push('/auth/change-password' as Href)} />
        <PrimaryButton label="Sign out" icon="log-out" variant="secondary" disabled={busy} onPress={signOut} />
        <PrimaryButton label="Sign out everywhere" icon="log-out" variant="secondary" disabled={busy} onPress={signOutEverywhere} />
      </View>

      <GlassCard radius={22} style={styles.card}>
        <ThemedText type="smallBold">Delete account</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Erases your account{synced ? ' and everything in the cloud' : ''} for good. This phone keeps its copy.
        </ThemedText>
        <PrimaryButton label="Delete my account" variant="danger" disabled={busy} onPress={deleteAccount} />
      </GlassCard>

      {site ? (
        <View style={styles.legal}>
          {LEGAL_PAGES.map((page) => (
            <ThemedText
              key={page.path}
              type="small"
              themeColor="textSecondary"
              accessibilityRole="link"
              style={styles.legalLink}
              onPress={() =>
                void openBrowserAsync(`${site}${page.path}`, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC }).catch((cause: unknown) =>
                  showError('Could not open the page', cause, `Open ${site}${page.path} in your browser.`),
                )
              }>
              {page.label}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { padding: Spacing.three, gap: 12 },
    lines: { gap: 2 },
    details: { paddingVertical: 12 },
    stack: { gap: Spacing.two },
    legalLink: { paddingVertical: 12, textDecorationLine: 'underline' },
    legal: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.one },
  }),
);
