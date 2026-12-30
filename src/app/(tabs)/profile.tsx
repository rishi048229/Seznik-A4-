/**
 * Me, in the Home design language ("Search First" + "Printer Card"): a large title, the account card (initials
 * avatar with a green ring on Plus), a dark Seznik Cloud card with sync and storage, the printer card, the AI
 * connection (a Plus tag on Free), Seznik paper, then grouped settings (appearance, simple view…) and help.
 */
import Constants from 'expo-constants';
import { type Href, router, useFocusEffect } from 'expo-router';
import * as Updates from 'expo-updates';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import { useCallback, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { SeznikMark, SeznikWordmark } from '@/components/brand-logo';
import { FadeIn } from '@/components/fade-in';
import { initialsOf } from '@/components/home/home-header';
import { SectionHeader } from '@/components/home/section-header';
import { ToggleRow } from '@/components/print-controls';
import { PlusTag } from '@/components/plus-tag';
import { PrinterPhoto } from '@/components/printer-photo';
import { ScreenErrorBoundary } from '@/components/screen-error-boundary';
import { SyncBanner } from '@/components/sync-banner';
import { ThemedText } from '@/components/themed-text';
import { switchThemeMode, ThemeToggleButton } from '@/components/theme-ripple';
import { StoryIcon } from '@/components/story-icon';
import { PAGE_MARGIN } from '@/constants/layout';
import { BottomTabInset, BrandFonts, Colors, currentThemeMode, MaxContentWidth, themedStyles } from '@/constants/theme';
import { setAppLock, useAppLock } from '@/lib/app-lock';
import { attempt } from '@/lib/attempt';
import { Alert, choose, confirm, showError, toast } from '@/lib/dialog';
import { isPaid, PLAN_NAMES, type Plan } from '@/lib/plan';
import { familyLabel, printerFamily } from '@/lib/printer/models';
import { turnNoticesBackOn } from '@/lib/printer/notice-store';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import { LEGAL_PAGES, websiteUrl } from '@/lib/sync/config';
import type { MeResponse } from '@/lib/sync/core/types';
import { describeSync, syncController, useSync } from '@/lib/sync/manager';
import type { ThemeMode } from '@/lib/theme-store';
import { setMovingIcons, setSimpleView, useUiPrefs } from '@/lib/ui-prefs';

const go = (path: string) => () => router.push(path as Href);


const THEME_LABEL: Record<ThemeMode, string> = {
  system: 'Auto · follows your phone',
  light: 'Light',
  dark: 'Dark',
};

function mb(bytes: number) {
  const v = bytes / (1024 * 1024);
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [me, setMe] = useState<MeResponse | null>(null);
  const printer = usePrinterStatus();
  const prefs = useUiPrefs();
  const lock = useAppLock();
  async function changeLock(on: boolean) {
    const r = await attempt(() => setAppLock(on));
    if (!r.ok) showError('Could not change App lock', r.error, 'Try again.');
    else toast(r.value ? { message: r.value } : { message: on ? 'App lock is on' : 'App lock is off', tone: 'success' });
  }
  const sync = useSync();

  // The app never opens without an account; the profile can still be missing for a moment while it loads.
  const signedIn = sync.signedIn;

  useFocusEffect(
    useCallback(() => {
      if (signedIn) syncController().me().then(setMe, () => setMe(null));
    }, [signedIn])
  );

  const user = sync.user;
  const plus = isPaid(user?.plan);
  const syncLine = describeSync(sync);
  const storage = signedIn && me && me.planStatus !== 'free' ? { used: me.usage.bytes, quota: me.usage.quotaBytes } : null;

  function pickTheme() {
    void choose<ThemeMode>({
      title: 'Appearance',
      message: 'Auto follows your phone’s light or dark setting.',
      options: [
        { value: 'light', label: 'Light', icon: 'sunny' },
        { value: 'dark', label: 'Dark', icon: 'moon' },
        { value: 'system', label: 'Auto', hint: 'Follow the phone', icon: 'phone-portrait' },
      ],
    }).then((picked) => {
      if (picked) switchThemeMode(picked);
    });
  }

  function noticesOn() {
    void confirm({
      title: 'Show print notices again?',
      message: 'Turns the thermal-paper reminder back on for every kind of document you switched it off for.',
      confirmLabel: 'Turn on',
    }).then((yes) => {
      if (yes) void turnNoticesBackOn().then(() => toast({ message: 'Print notices are on', tone: 'success' }));
    });
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.pad, { paddingBottom: BottomTabInset + 24 }]}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <ThemedText style={styles.eyebrow}>Account, printer and settings</ThemedText>
            <ThemedText accessibilityRole="header" style={styles.title}>
              Me
            </ThemedText>
          </View>

          <ScreenErrorBoundary>
            <View style={styles.body}>
              <FadeIn delay={20}>
                <AccountCard
                  name={user?.name?.trim() || null}
                  contact={user?.email || user?.phone || null}
                  plan={user?.plan ?? 'free'}
                  plus={plus}
                />
              </FadeIn>

              <SyncBanner />

              <FadeIn delay={50}>
                <CloudCard plus={plus} line={syncLine} storage={storage} />
              </FadeIn>

              <FadeIn delay={80}>
                <SectionHeader title="Your printer" />
              </FadeIn>
              <FadeIn delay={100}>
                <PrinterBlock printer={printer} />
              </FadeIn>

              <View style={styles.listCard}>
                <Row
                  icon="sparkles"
                  title="Connect an AI"
                  subtitle={plus ? 'Claude or ChatGPT can make pages that print here' : 'With Plus, Claude or ChatGPT can make pages that print here'}
                  onPress={go(plus ? '/ai' : '/plus')}
                  right={plus ? undefined : <PlusTag />}
                  first
                />
              </View>

              <AnimatedPressable accessibilityLabel="Seznik paper and rolls. Shop from us, delivered." onPress={go('/store')} style={styles.paperCard}>
                <View style={styles.paperIcon}>
                  <StoryIcon name="bag-handle" size={34} />
                </View>
                <View style={styles.flex}>
                  <ThemedText style={styles.paperTitle}>Seznik paper & rolls</ThemedText>
                  <ThemedText style={styles.paperText}>Rolls, sheets, labels and printers, delivered by Amazon.</ThemedText>
                </View>
                <AppIcon name="chevron-forward" size={18} color="#A4472A" />
              </AnimatedPressable>

              <SectionHeader title="Where your work is kept" />
              <WhereKept plus={plus} />

              <SectionHeader title="Settings" />
              <View style={styles.listCard}>
                <Row icon={plus ? 'cloud' : 'phone-portrait'} title="Storage & sync" subtitle={syncLine} onPress={go('/account')} first />
                <Row icon="folder-open" title="Cloud files" subtitle={plus ? 'Your PDFs, documents and photos' : 'Keep files in your account, with Plus'} onPress={go('/files')} />
                <Row icon="contrast-outline" title="Appearance" subtitle={THEME_LABEL[currentThemeMode()]} onPress={pickTheme} right={<ThemeToggleButton />} />
                <View style={[styles.toggleWrap, styles.rowDivider]}>
                  <View style={styles.rowIcon}>
                    <StoryIcon name="contrast" size={34} />
                  </View>
                  <View style={styles.flex}>
                    <ToggleRow
                      title="Simple view"
                      hint={
                        prefs.simple && !prefs.simpleChosen
                          ? 'On because your phone asks for less motion or transparency.'
                          : 'High contrast, solid backgrounds, no animation. Good outdoors.'
                      }
                      value={prefs.simple}
                      onChange={setSimpleView}
                    />
                  </View>
                </View>
                <View style={[styles.toggleWrap, styles.rowDivider]}>
                  <View style={styles.rowIcon}>
                    <StoryIcon name="sparkles" size={34} />
                  </View>
                  <View style={styles.flex}>
                    <ToggleRow
                      title="Moving icons"
                      hint={
                        prefs.systemStill && !prefs.iconsMove
                          ? 'Still because your phone has animations switched off. Switch on to move them anyway.'
                          : 'Icons on the page move one after another.'
                      }
                      value={prefs.iconsMove}
                      onChange={setMovingIcons}
                    />
                  </View>
                </View>
                <View style={[styles.toggleWrap, styles.rowDivider]}>
                  <View style={styles.rowIcon}>
                    <StoryIcon name="lock-closed" size={34} />
                  </View>
                  <View style={styles.flex}>
                    <ToggleRow title="App lock" hint="Asks for your fingerprint, face or phone PIN to open the app." value={lock.on} onChange={(on) => void changeLock(on)} />
                  </View>
                </View>
                <Row icon="key" title="Devices & security" subtitle="Who is signed in, their printers, recent activity" onPress={go('/auth/devices')} />
                <Row icon="time" title="Thermal paper notices" subtitle="The reminder before official prints that thermal paper fades" onPress={noticesOn} />
              </View>

              <SectionHeader title="Help & about" />
              <View style={styles.listCard}>
                <Row
                  icon="cloud-download"
                  title="App updates"
                  value={Updates.isEmbeddedLaunch || !Updates.createdAt ? 'Built-in' : Updates.createdAt.toLocaleDateString()}
                  onPress={() => void checkForAppUpdate()}
                  first
                />
                <Row
                  icon="help-circle"
                  title="Help"
                  onPress={() =>
                    Alert.alert(
                      'Quick help',
                      '1. Turn the printer on, then open Printer to connect.\n2. Tap + to print a PDF, photo, scan, label or site plan.\n3. Check the preview: it shows exactly what will print.\n4. Tattoos print mirrored on tattoo paper by themselves.'
                    )
                  }
                />
                {websiteUrl() ? <Row icon="shield-checkmark" title="Privacy & terms" subtitle="Privacy policy, terms, deleting your data" onPress={() => void openLegal()} /> : null}
                <Row
                  icon="information-circle"
                  title="About"
                  onPress={() =>
                    Alert.alert('A4 Print by Seznik', 'Print documents, photos, site plans, labels and temporary tattoos on A4. No ink, no cables. Here for you.')
                  }
                />
              </View>

              <View style={styles.brand}>
                <SeznikMark size={36} />
                <View style={styles.brandText}>
                  <SeznikWordmark height={14} />
                  <ThemedText type="caption" themeColor="textSecondary">
                    A4 Print · version {Constants.expoConfig?.version ?? '—'} · Here for you.
                  </ThemedText>
                </View>
              </View>
            </View>
          </ScreenErrorBoundary>
        </View>
      </ScrollView>
    </View>
  );
}

function AccountCard({
  name,
  contact,
  plan,
  plus,
}: {
  name: string | null;
  contact: string | null;
  plan: Plan;
  plus: boolean;
}) {
  const initials = initialsOf(name);
  const avatar = (
    <View style={[styles.avatarRing, plus && styles.avatarRingPlus]}>
      <View style={styles.avatar}>{initials ? <ThemedText style={styles.avatarText}>{initials}</ThemedText> : <AppIcon name="person" size={24} color={Colors.light.onPrimary} />}</View>
    </View>
  );

  return (
    <AnimatedPressable accessibilityLabel={`${name ?? contact ?? 'Your account'}, ${PLAN_NAMES[plan]}. Manage account`} onPress={go('/account')} style={styles.account}>
      {avatar}
      <View style={styles.flex}>
        <ThemedText style={styles.accountName} numberOfLines={1}>
          {name ?? contact ?? 'Your account'}
        </ThemedText>
        {name && contact ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {contact}
          </ThemedText>
        ) : null}
        <View style={styles.planLine}>
          <View style={[styles.planPill, plus && styles.planPillPlus]}>
            {plus ? <AppIcon name="star" size={11} color={Colors.light.onPrimary} /> : null}
            <ThemedText style={[styles.planPillText, plus && styles.planPillTextPlus]}>{PLAN_NAMES[plan]}</ThemedText>
          </View>
        </View>
      </View>
      <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

/** In a few words: where the person's work is, on Free and on Plus. */
function WhereKept({ plus }: { plus: boolean }) {
  const lines: { icon: AppIconName; title: string; text: string }[] = [
    { icon: 'phone-portrait', title: 'On this phone', text: 'What you make is saved inside the app. After you sign in once it works without internet.' },
    plus
      ? { icon: 'cloud', title: 'Copied to your cloud', text: 'Plus keeps a copy in your own account, so your other devices show it too.' }
      : { icon: 'shield-checkmark', title: 'Nothing is uploaded', text: 'We keep only your sign-in details, signed-in devices and daily tool counts. Cloud comes with Plus.' },
    { icon: 'folder-open', title: 'Files you save', text: 'Find them in your phone’s Download folder, inside “A4 Seznik”.' },
  ];
  return (
    <View style={styles.listCard}>
      {lines.map((line, i) => (
        <View key={line.title} style={[styles.row, i > 0 && styles.rowDivider]}>
          <View style={styles.rowIcon}>
            <StoryIcon name={line.icon} size={34} />
          </View>
          <View style={styles.flex}>
            <ThemedText type="smallBold">{line.title}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {line.text}
            </ThemedText>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Always-dark card, like Home's second (Cloud) card. */
function CloudCard({
  plus,
  line,
  storage,
}: {
  plus: boolean;
  line: string;
  storage: { used: number; quota: number } | null;
}) {
  const share = storage && storage.quota > 0 ? Math.min(1, storage.used / storage.quota) : 0;
  const action = plus ? { label: 'Manage', href: '/account' } : { label: 'See Plus', href: '/plus' };
  return (
    <View style={styles.cloud}>
      <View style={styles.cloudTop}>
        <ThemedText style={styles.cloudEyebrow}>Seznik Cloud</ThemedText>
        {plus ? (
          <View style={styles.plusTag}>
            <AppIcon name="star" size={11} color={Colors.light.onPrimary} />
            <ThemedText style={styles.plusTagText}>Plus</ThemedText>
          </View>
        ) : null}
      </View>

      {storage ? (
        <View style={styles.meterBlock}>
          <View style={styles.meterHead}>
            <ThemedText style={styles.meterBig}>{mb(storage.used)} MB</ThemedText>
            <ThemedText style={styles.meterSmall}>of {mb(storage.quota)} MB used</ThemedText>
          </View>
          <View style={styles.meter}>
            <View style={[styles.meterFill, { width: `${Math.max(share * 100, storage.used ? 2 : 0)}%` }]} />
          </View>
          <ThemedText style={styles.cloudNote}>Documents, designs, photos and print history</ThemedText>
        </View>
      ) : (
        <View style={styles.cloudPitch}>
          <ThemedText style={styles.cloudTitle}>{plus ? 'Your pages, everywhere' : 'On this phone only'}</ThemedText>
          {plus ? null : <ThemedText style={styles.tickText}>Plus shows your work on your other devices and the website.</ThemedText>}
          {(plus ? ['Synced across phone and website', 'All premium templates', 'Print from anywhere'] : []).map((item) => (
            <View key={item} style={styles.tick}>
              <AppIcon name="checkmark" size={16} color="#7CF5B0" />
              <ThemedText style={styles.tickText}>{item}</ThemedText>
            </View>
          ))}
        </View>
      )}

      <View style={styles.cloudFoot}>
        <AnimatedPressable accessibilityLabel={`Storage and sync: ${line}`} onPress={go('/account')} style={styles.cloudStatus}>
          <AppIcon name={plus ? 'cloud-done' : 'phone-portrait'} size={16} color="rgba(255,255,255,0.72)" />
          <ThemedText style={styles.cloudStatusText} numberOfLines={2}>
            {plus ? line : 'Works offline'}
          </ThemedText>
        </AnimatedPressable>
        <AnimatedPressable accessibilityLabel={action.label} onPress={go(action.href)} style={styles.cloudBtn}>
          <ThemedText style={styles.cloudBtnText}>{action.label}</ThemedText>
          <AppIcon name="arrow-forward" size={15} color={Colors.light.primaryDeep} />
        </AnimatedPressable>
      </View>
    </View>
  );
}

function PrinterBlock({ printer }: { printer: ReturnType<typeof usePrinterStatus> }) {
  const family = printer.connected ? printerFamily(printer.model as never, printer.name) : null;
  const battery = batteryLabel(printer.info);
  const paper = printer.info?.paper?.trim();
  const firmware = printer.info?.version?.trim();

  if (!printer.connected) {
    return (
      <View style={styles.printer}>
        <View style={styles.printerHead}>
          <View style={styles.offPhotos}>
            <PrinterPhoto family="a4-lite" width={62} height={50} />
            <PrinterPhoto family="a4-hd" width={62} height={50} />
          </View>
          <View style={styles.flex}>
            <ThemedText style={styles.printerName} numberOfLines={1}>
              No printer
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
              A4 Lite or A4 HD, over Bluetooth
            </ThemedText>
            <View style={[styles.statusPill, styles.statusPillOff]}>
              <View style={[styles.statusDot, styles.statusDotOff]} />
              <ThemedText style={[styles.statusText, styles.statusTextOff]}>Not connected</ThemedText>
            </View>
          </View>
        </View>
        <AnimatedPressable accessibilityLabel="Connect your printer" onPress={go('/connect')} style={[styles.printerBtn, styles.printerBtnPrimary]}>
          <AppIcon name="bluetooth" size={17} color={Colors.light.onPrimary} />
          <ThemedText style={[styles.printerBtnText, styles.printerBtnTextPrimary]}>Connect printer</ThemedText>
        </AnimatedPressable>
      </View>
    );
  }

  const name = familyLabel(family) ?? printer.name ?? 'Printer';
  return (
    <View style={styles.printer}>
      <View style={styles.printerHead}>
        {family === 'a4-lite' || family === 'a4-hd' ? (
          <PrinterPhoto family={family} width={112} height={72} />
        ) : (
          <View style={styles.printerIcon}>
            <StoryIcon name="print" size={64} />
          </View>
        )}
        <View style={styles.flex}>
          <ThemedText style={styles.printerName} numberOfLines={1}>
            {name}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {printer.name ?? 'Seznik printer'}
          </ThemedText>
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <ThemedText style={styles.statusText}>Connected</ThemedText>
          </View>
        </View>
      </View>
      <View style={styles.stats}>
        <Stat label="Battery" value={battery ?? 'Checking…'} />
        <View style={styles.statDivider} />
        <Stat label="Paper" value={paper || 'Ready'} />
        <View style={styles.statDivider} />
        <Stat label="Firmware" value={firmware || '—'} />
      </View>
      <AnimatedPressable accessibilityLabel="Printer settings" onPress={go('/connect')} style={styles.printerBtn}>
        <ThemedText style={styles.printerBtnText}>Printer settings</ThemedText>
        <AppIcon name="chevron-forward" size={16} color={Colors.light.primaryInk} />
      </AnimatedPressable>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold" numberOfLines={1}>
        {value}
      </ThemedText>
    </View>
  );
}

/** One row of a grouped settings card: icon tile, title, subtitle or value, chevron (or a control on the right). */
function Row({
  icon,
  title,
  subtitle,
  value,
  onPress,
  first,
  right,
}: {
  icon: AppIconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress: () => void;
  first?: boolean;
  right?: ReactNode;
}) {
  return (
    <AnimatedPressable accessibilityLabel={[title, subtitle, value].filter(Boolean).join('. ')} onPress={onPress} style={[styles.row, !first && styles.rowDivider]}>
      <View style={styles.rowIcon}>
        <StoryIcon name={icon} size={34} />
      </View>
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {value ? (
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.rowValue}>
          {value}
        </ThemedText>
      ) : null}
      {right ?? <AppIcon name="chevron-forward" size={17} color={Colors.light.textSecondary} />}
    </AnimatedPressable>
  );
}

/** Privacy policy, terms and account deletion live on the website (one source of truth for app and web). */
async function openLegal() {
  const site = websiteUrl();
  if (!site) return;
  const picked = await choose<string>({
    title: 'Privacy & terms',
    options: LEGAL_PAGES.map((p) => ({ value: p.path, label: p.label, icon: 'document-text' as const })),
  });
  if (!picked) return;
  try {
    await openBrowserAsync(`${site}${picked}`, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC });
  } catch (error) {
    showError('Could not open the page', error, `Open ${site}${picked} in your browser.`);
  }
}

/** Checks the configured update server (see app.config.js) and restarts into a new update. */
async function checkForAppUpdate() {
  if (!Updates.isEnabled) {
    Alert.alert('App updates', 'New versions of A4 Print arrive through the Play Store. Open the Play Store and update the app there.');
    return;
  }
  try {
    const result = await Updates.checkForUpdateAsync();
    if (!result.isAvailable) {
      Alert.alert('Up to date', 'This phone already has the newest version.');
      return;
    }
    await Updates.fetchUpdateAsync();
    const restart = await confirm({
      title: 'Update ready',
      message: 'A new version is downloaded. Restart the app to use it?',
      confirmLabel: 'Restart now',
      cancelLabel: 'Later',
    });
    if (restart) void Updates.reloadAsync();
  } catch (error) {
    showError('Could not check for updates', error, 'Try again in a moment.');
  }
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    pad: {
      alignItems: 'center',
      paddingHorizontal: PAGE_MARGIN,
    },
    inner: {
      width: '100%',
      maxWidth: MaxContentWidth,
    },
    flex: {
      flex: 1,
      gap: 2,
    },
    header: {
      gap: 4,
      paddingTop: 6,
    },
    eyebrow: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.textSecondary,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 28,
      lineHeight: 33,
      letterSpacing: -0.7,
      color: Colors.light.text,
    },
    body: {
      gap: 16,
      paddingTop: 18,
    },
    account: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: 22,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    avatarRing: {
      width: 58,
      height: 58,
      borderRadius: 29,
      padding: 3,
      borderWidth: 2,
      borderColor: Colors.light.border,
    },
    avatarRingPlus: {
      borderColor: Colors.light.primary,
    },
    avatar: {
      flex: 1,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.primarySolid,
    },
    avatarText: {
      fontFamily: BrandFonts.bold,
      fontSize: 19,
      lineHeight: 24,
      color: Colors.light.onPrimary,
    },
    accountName: {
      fontFamily: BrandFonts.bold,
      fontSize: 18,
      lineHeight: 23,
      letterSpacing: -0.3,
      color: Colors.light.text,
    },
    planLine: {
      flexDirection: 'row',
      marginTop: 4,
    },
    planPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    planPillPlus: {
      backgroundColor: Colors.light.primarySolid,
      borderColor: Colors.light.primarySolid,
    },
    planPillText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.text,
    },
    planPillTextPlus: {
      color: Colors.light.onPrimary,
    },
    cloud: {
      borderRadius: 26,
      padding: 20,
      gap: 16,
      overflow: 'hidden',
      backgroundColor: '#141414',
      experimental_backgroundImage: 'radial-gradient(circle at 90% 0%, rgba(0, 180, 81, 0.22), transparent 55%), linear-gradient(160deg, #1F1F1F 0%, #0F0F0F 100%)',
      boxShadow: '0 18px 36px -18px rgba(10, 30, 20, 0.6)',
    },
    cloudTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cloudEyebrow: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 16,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.72)',
    },
    plusTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      height: 24,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: Colors.light.primarySolid,
    },
    plusTagText: {
      fontFamily: BrandFonts.bold,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.onPrimary,
    },
    meterBlock: {
      gap: 8,
    },
    meterHead: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      columnGap: 6,
    },
    meterBig: {
      fontFamily: BrandFonts.bold,
      fontSize: 30,
      lineHeight: 36,
      letterSpacing: -0.6,
      color: '#FFFFFF',
    },
    meterSmall: {
      fontFamily: BrandFonts.medium,
      fontSize: 14,
      lineHeight: 18,
      color: 'rgba(255,255,255,0.7)',
    },
    meter: {
      height: 8,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.14)',
      overflow: 'hidden',
    },
    meterFill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: Colors.light.primary,
    },
    cloudNote: {
      fontFamily: BrandFonts.medium,
      fontSize: 12.5,
      lineHeight: 17,
      color: 'rgba(255,255,255,0.65)',
    },
    cloudPitch: {
      gap: 8,
    },
    cloudTitle: {
      marginBottom: 2,
      fontFamily: BrandFonts.bold,
      fontSize: 22,
      lineHeight: 27,
      letterSpacing: -0.5,
      color: '#FFFFFF',
    },
    tick: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    tickText: {
      flex: 1,
      fontFamily: BrandFonts.medium,
      fontSize: 14,
      lineHeight: 19,
      color: 'rgba(255,255,255,0.88)',
    },
    cloudFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: 'rgba(255,255,255,0.18)',
    },
    cloudStatus: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 44,
    },
    cloudStatusText: {
      flex: 1,
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: 'rgba(255,255,255,0.78)',
    },
    cloudBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 44,
      paddingHorizontal: 16,
      borderRadius: 999,
      backgroundColor: '#FFFFFF',
    },
    cloudBtnText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14.5,
      lineHeight: 19,
      color: '#04140A',
    },
    printer: {
      gap: 14,
      padding: 16,
      borderRadius: 22,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    printerHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    offPhotos: {
      flexDirection: 'row',
      gap: 4,
    },
    printerIcon: {
      width: 112,
      height: 72,
      alignItems: 'center',
      justifyContent: 'center',
    },
    printerName: {
      fontFamily: BrandFonts.bold,
      fontSize: 18,
      lineHeight: 23,
      letterSpacing: -0.3,
      color: Colors.light.text,
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      marginTop: 4,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: Colors.light.backgroundElement,
    },
    statusPillOff: {
      backgroundColor: Colors.light.surfaceRaised,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: Colors.light.primary,
    },
    statusDotOff: {
      backgroundColor: Colors.light.muted,
    },
    statusText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      color: Colors.light.primaryDark,
    },
    statusTextOff: {
      color: Colors.light.textSecondary,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 16,
      backgroundColor: Colors.light.surfaceRaised,
    },
    stat: {
      flex: 1,
      gap: 1,
    },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      height: 30,
      marginHorizontal: 12,
      backgroundColor: Colors.light.borderStrong,
    },
    printerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      height: 46,
      borderRadius: 999,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    printerBtnPrimary: {
      backgroundColor: Colors.light.primarySolid,
      borderColor: Colors.light.primarySolid,
    },
    printerBtnText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14.5,
      lineHeight: 19,
      color: Colors.light.primaryInk,
    },
    printerBtnTextPrimary: {
      color: Colors.light.onPrimary,
    },
    paperCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 20,
      backgroundColor: '#FFF1EB',
      borderWidth: 1,
      borderColor: '#FFD9CB',
    },
    paperIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    paperTitle: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: '#5A2A18',
    },
    paperText: {
      fontFamily: BrandFonts.medium,
      fontSize: 12.5,
      lineHeight: 17,
      color: '#7A4330',
    },
    listCard: {
      borderRadius: 20,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 60,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.light.border,
    },
    rowIcon: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowValue: {
      maxWidth: '40%',
      fontFamily: BrandFonts.semibold,
    },
    toggleWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginTop: 8,
      paddingVertical: 8,
    },
    brandText: {
      flexShrink: 1,
      gap: 4,
    },
  })
);
