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
import { cloudHost, LEGAL_PAGES, websiteUrl } from '@/lib/sync/config';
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
  const cloud = sync.mode === 'cloud';
  const host = cloudHost();
  const site = websiteUrl();

  useFocusEffect(
    useCallback(() => {
      if (!cloud) return;
      controller.me().then(setMe, () => setMe(null));
    }, [cloud, controller]),
  );

  async function exportData() {
    // The account holds nothing on the free plan, or without an account: export what is on this phone.
    const inCloud = cloud && sync.sync.status !== 'plan-required' && sync.sync.status !== 'signed-out';
    const items = inCloud ? await controller.exportAll() : await exportLocalData();
    const ok = await saveToPhone('a4-print-my-data.json', 'application/json', JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2));
    if (ok) Alert.alert('Saved', `${items.length} items exported. Photos are not inside the file.`);
  }

  function showFailures() {
    const list = controller.failures();
    const lines = list.slice(0, 12).map((f) => `• ${f.title || 'Untitled'} (${f.collection === 'designs' ? 'design' : f.collection}): ${f.reason}`);
    if (list.length > 12) lines.push(`…and ${list.length - 12} more`);
    Alert.alert('Items that could not be synced', `${lines.join('\n')}\n\nThey stay on this phone. Edit one to try again.`);
  }

  function goOffline() {
    void (async () => {
      const pick = await choose<'keep' | 'remove'>({
        title: 'Use this phone only?',
        message: 'You will be signed out. Your account and its cloud copy stay.',
        options: [
          { value: 'keep', label: 'Keep everything on this phone', icon: 'phone-portrait' },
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
    <Screen title="Storage & sync" subtitle="Where your data lives." tabBar={false}>
      <SyncBanner />
      <GlassCard radius={22} style={styles.card}>
        <ThemedText type="subheading">{cloud ? 'Cloud sync is on' : 'This phone only'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {cloud
            ? 'Your data is saved to your account and shows on the website and your other devices.'
            : 'Nothing leaves this phone. No account is used.'}
        </ThemedText>
        {cloud ? (
          <>
            <ThemedText type="smallBold">{sync.user?.email ?? sync.user?.phone ?? 'Signed in'}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {describeSync(sync)}
              {sync.sync.pending > 0 ? ` · ${sync.sync.pending} waiting` : ''}
            </ThemedText>
            {sync.sync.rejected > 0 ? (
              <ThemedText type="small" themeColor="primaryDark" onPress={showFailures} accessibilityRole="button" style={styles.details}>
                {sync.sync.rejected} {sync.sync.rejected === 1 ? 'item' : 'items'} could not be synced · Details
              </ThemedText>
            ) : null}
            {me ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {me.plan === 'free' ? 'Free plan' : `${me.plan[0].toUpperCase()}${me.plan.slice(1)} plan`}
                {me.planStatus !== 'free' ? ` · ${me.usage.items} items · ${megabytes(me.usage.bytes)} of ${megabytes(me.usage.quotaBytes)} used` : ''}
              </ThemedText>
            ) : null}
            {host ? (
              <ThemedText type="caption" themeColor="textSecondary">
                Cloud: connected to {host}
              </ThemedText>
            ) : null}
          </>
        ) : null}
      </GlassCard>

      {cloud && sync.sync.status === 'plan-required' ? (
        <GlassCard radius={22} style={styles.card}>
          <ThemedText type="subheading">Cloud sync is a Plus feature</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Your account is on the free plan. Everything keeps working on this phone, and nothing is lost. Plus saves your data to your account and shows it on the website and your other devices.
          </ThemedText>
          <PrimaryButton label="About Plus" icon="star" onPress={() => router.push('/plus' as Href)} />
          <PrimaryButton label="Check my plan again" variant="secondary" disabled={busy} onPress={() => void run(async () => void (await controller.me()))} />
        </GlassCard>
      ) : null}
      {cloud && sync.sync.readOnly ? (
        <GlassCard radius={22} style={styles.card}>
          <ThemedText type="smallBold">Your plan has ended</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            You can still see and export everything. New changes stay on this phone until the plan is renewed.
          </ThemedText>
        </GlassCard>
      ) : null}

      <ErrorText message={error ?? (cloud ? sync.sync.error : null)} />

      {cloud ? (
        sync.sync.status === 'signed-out' ? (
          <PrimaryButton label="Sign in again" onPress={() => router.push('/auth' as Href)} />
        ) : (
          <PrimaryButton label={sync.sync.status === 'syncing' ? 'Syncing…' : 'Sync now'} icon="sync" disabled={busy || sync.sync.status === 'syncing'} onPress={() => void run(() => controller.syncNow({ manual: true }))} />
        )
      ) : sync.configured ? (
        <PrimaryButton label="Sign in to sync" icon="cloud" onPress={() => router.push('/auth' as Href)} />
      ) : (
        <ThemedText type="smallBold" themeColor="textSecondary">
          Cloud sync is not set up yet.
        </ThemedText>
      )}

      {cloud ? (
        <View style={styles.stack}>
          <PrimaryButton label="Export my data" icon="download" variant="secondary" disabled={busy} onPress={() => void run(exportData)} />
          <PrimaryButton label="My devices" icon="phone-portrait" variant="secondary" disabled={busy} onPress={() => router.push('/auth/devices' as Href)} />
          <PrimaryButton label="Change password" icon="lock-closed" variant="secondary" disabled={busy} onPress={() => router.push('/auth/change-password' as Href)} />
          <PrimaryButton label="Sign out everywhere" icon="log-out" variant="secondary" disabled={busy} onPress={signOutEverywhere} />
          <PrimaryButton label="Use this phone only" icon="phone-portrait" variant="secondary" disabled={busy} onPress={goOffline} />
        </View>
      ) : (
        <PrimaryButton label="Export my data" icon="download" variant="secondary" disabled={busy} onPress={() => void run(exportData)} />
      )}

      {cloud ? (
        <GlassCard radius={22} style={[styles.card, styles.danger]}>
          <ThemedText type="smallBold">Delete account</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Erases your account and everything in the cloud for good. This phone keeps its copy.
          </ThemedText>
          <PrimaryButton label="Delete my account" variant="danger" disabled={busy} onPress={deleteAccount} />
        </GlassCard>
      ) : null}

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
    card: { padding: Spacing.three, gap: Spacing.one },
    details: { paddingVertical: 12 },
    danger: { marginTop: Spacing.three, gap: Spacing.two },
    stack: { gap: Spacing.two },
    legalLink: { paddingVertical: 12, textDecorationLine: 'underline' },
    legal: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.one, paddingTop: Spacing.two },
  }),
);
