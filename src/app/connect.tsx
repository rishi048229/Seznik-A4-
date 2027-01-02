import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Vibration, View } from 'react-native';
import { File } from 'expo-file-system';
import { type Href, router, useFocusEffect } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Alert, showError, toast } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PaperPicker } from '@/components/paper-picker';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThermalPaperCard } from '@/components/thermal-notice';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { nativePrintOptions, loadPrintSettings } from '@/lib/printer/settings';
import { paperName } from '@/lib/printer/paper';
import { askPaperEdge } from '@/lib/printer/paper-edge';
import { usePaperSetup } from '@/lib/printer/paper-store';
import { createA4TestPdf } from '@/lib/printer/test-page';
import { usePrintServiceState } from '@/lib/printer/system-print';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import { planAllows } from '@/lib/plan';
import { useSync } from '@/lib/sync/manager';
import AsyncStorage from '@/lib/sync/synced-storage';
import { FAMILY_NAME_HINT, SEZNIK_FAMILIES, familyLabel, printerFamily, seznikFamily, type SeznikFamily } from '@/lib/printer/models';
import { PlusTag } from '@/components/plus-tag';
import { PrinterHero, type ConnectState } from '@/components/printer-hero';
import { PrinterPhoto } from '@/components/printer-photo';
import { setAutoPrint, useRemotePrintInbox } from '@/lib/remote-print/inbox';
import {
  addConnectionListener,
  addPrintProgressListener,
  addPrinterDeviceListener,
  isPaperEdgeMissing,
  isPrintStopped,
  isThermalPrinterAvailable,
  thermalPrinter,
  unavailableMessage,
  type ConnectedPrinter,
  type PrinterDevice,
} from 'thermal-printer';

const SEARCH_TIMEOUT_MS = 20000;
/** The printer family picked with the A4 Lite / A4 HD buttons (kept between visits). */
const FAMILY_KEY = 'a4.printer.family';

/** Seznik printers only: A4 Lite (seznik_A4lite_…, C80…) and A4 HD (A80… / A80H…). */
function deviceFamily(device: PrinterDevice): SeznikFamily | null {
  return seznikFamily(device.btName, device.name);
}

type AutoOff = '10' | '30' | '60';

/** The printer answers with its own wording ("30 分钟"); '' (nothing selected) when it is another value or unknown. */
function printerAutoOff(reported?: string): AutoOff | '' {
  const minutes = Number.parseInt(reported ?? '', 10);
  return minutes === 10 ? '10' : minutes === 30 ? '30' : minutes === 60 ? '60' : '';
}

function deleteQuietly(uri: string | null) {
  if (!uri) return;
  try {
    new File(uri).delete();
  } catch {
    // A left-over file in the cache is harmless.
  }
}

const HINT_COPY: Record<ConnectState, string> = {
  idle: 'Turn your printer on, then search.',
  searching: 'Looking for your printer… Turn it on and keep it close.',
  found: 'Tap your printer to connect.',
  connecting: 'Connecting…',
  connected: 'Ready to print.',
  failed: "Printer's off or too far. Turn it on and move closer.",
  timeout: 'Turn it on, keep it close, then search again.',
};

export default function ConnectScreen() {
  const available = isThermalPrinterAvailable();
  const [paired, setPaired] = useState<PrinterDevice[]>([]);
  const [nearby, setNearby] = useState<PrinterDevice[]>([]);
  const [connected, setConnected] = useState<ConnectedPrinter | null>(() => thermalPrinter.getConnectedPrinter());
  const [phase, setPhase] = useState<ConnectState>(() => (thermalPrinter.isConnected() ? 'connected' : 'idle'));
  const [connectingTo, setConnectingTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const { info } = usePrinterStatus();
  const [busy, setBusy] = useState<'print' | 'check' | null>(null);
  /** Picked here; until then the printer's own setting is shown. */
  const [pickedAutoOff, setPickedAutoOff] = useState<AutoOff | null>(null);
  const [family, setFamily] = useState<SeznikFamily | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [otherModel, setOtherModel] = useState(false);
  const searchRun = useRef(0);
  /** Set at once on tap: a second tap before the screen redraws would cancel the first connection. */
  const connecting = useRef(false);
  const working = useRef(false);

  /** Null when the paired printers were read, otherwise why not (Bluetooth off or not allowed). */
  const loadPaired = useCallback(async (): Promise<Error | null> => {
    if (!available) return new Error(unavailableMessage());
    try {
      setPaired(await thermalPrinter.getPairedPrinters());
      return null;
    } catch (error) {
      return error instanceof Error ? error : new Error('Try again.');
    }
  }, [available]);

  /** 'auto' = started by opening the page: a problem is shown on the page only, never as a popup. */
  const search = useCallback(async (start: 'auto' | 'tap') => {
    if (!available) {
      Alert.alert('Install the app build', unavailableMessage());
      return;
    }
    const run = ++searchRun.current;
    setFailure(null);
    setNearby([]);
    setPhase('searching');
    const problem = await loadPaired();
    // Connected to a paired printer, searched again or left the screen meanwhile: scanning now would slow that down.
    if (searchRun.current !== run) return;
    if (problem) {
      // The scan needs the same permission and Bluetooth: it would only fail again.
      if (start === 'tap') showPrinterError('Could not read Bluetooth devices', problem);
      setPhase('failed');
      setFailure('Turn on Bluetooth and allow the app to use it, then try again.');
      return;
    }
    const stop = setTimeout(() => {
      if (searchRun.current !== run) return;
      void thermalPrinter.stopScan();
      setPhase((current) => (current === 'searching' ? 'found' : current));
    }, SEARCH_TIMEOUT_MS);
    try {
      await thermalPrinter.scan();
    } catch (error) {
      if (searchRun.current === run) {
        clearTimeout(stop);
        setPhase('failed');
        setFailure(error instanceof Error ? error.message : null);
        if (start === 'tap') showPrinterError('Could not search', error);
        return;
      }
    }
    clearTimeout(stop);
    if (searchRun.current !== run) return;
    setPhase((current) => (current === 'searching' ? 'found' : current));
  }, [available, loadPaired]);

  useFocusEffect(
    useCallback(() => {
      const current = thermalPrinter.getConnectedPrinter();
      setConnected(current);
      const devices = addPrinterDeviceListener((device) => {
        setNearby((list) => {
          const index = list.findIndex((item) => item.address === device.address);
          if (index === -1) return [...list, device];
          const next = list.slice();
          next[index] = device;
          return next;
        });
      });
      if (current) {
        setPhase('connected');
        void loadPaired();
      } else {
        void search('auto');
      }
      return () => {
        searchRun.current += 1;
        devices.remove();
        void thermalPrinter.stopScan();
      };
    }, [loadPaired, search])
  );

  useEffect(() => {
    const subscription = addConnectionListener((change) => {
      const next = change.connected && change.address ? (thermalPrinter.getConnectedPrinter() ?? { name: change.name, address: change.address }) : null;
      setConnected(next);
      setPickedAutoOff(null);
      // Also when a print from another app connected it.
      if (next) setPhase('connected');
      else setPhase((value) => (value === 'connected' ? 'found' : value));
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(FAMILY_KEY)
      .then((value) => {
        if (value === 'a4-lite' || value === 'a4-hd') setFamily(value);
      })
      .catch(() => undefined);
  }, []);

  function chooseFamily(next: SeznikFamily) {
    setFamily(next);
    setShowAll(false);
    AsyncStorage.setItem(FAMILY_KEY, next).catch(() => undefined);
    if (!connected && phase !== 'searching' && phase !== 'connecting') void search('tap');
  }

  async function connect(device: PrinterDevice) {
    if (connecting.current) return;
    connecting.current = true;
    searchRun.current += 1;
    void thermalPrinter.stopScan();
    setConnectingTo(device.address);
    setFailure(null);
    setPhase('connecting');
    try {
      const name = await thermalPrinter.connect(device.address);
      setConnected({ name: name || device.name, address: device.address, model: device.model });
      setPhase('connected');
      Vibration.vibrate(30);
    } catch (error) {
      setConnected(thermalPrinter.getConnectedPrinter());
      setPhase('failed');
      setFailure(error instanceof Error ? error.message : null);
    }
    connecting.current = false;
    setConnectingTo(null);
  }

  async function disconnect() {
    try {
      await thermalPrinter.disconnect();
    } catch (error) {
      showPrinterError('Could not disconnect', error);
    }
    setConnected(thermalPrinter.getConnectedPrinter());
    setPhase(thermalPrinter.isConnected() ? 'connected' : 'found');
  }

  // Separate sheets: the printer waits for one before it prints.
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    const subscription = addPrintProgressListener((progress) => setWaiting(!progress.done && progress.waiting === true));
    return () => subscription.remove();
  }, []);

  async function printA4Test() {
    if (working.current) return;
    working.current = true;
    setBusy('print');
    let uri: string | null = null;
    try {
      uri = await createA4TestPdf(connected?.name ?? null, seznikFamily(connected?.name) === 'a4-hd' ? 12 : 8);
      // The check only means something as a plain upright page on normal paper, whatever the last document used.
      const settings = await loadPrintSettings('document', { paper: 'roll', content: 'text', quality: 'standard', heat: undefined, contrast: 3, orientation: 'portrait', mirrored: false });
      await thermalPrinter.printFile(uri, nativePrintOptions(settings));
      Alert.alert('Test page printed', 'All four black corners and the frame should be on the paper.');
    } catch (error) {
      if (isPaperEdgeMissing(error)) askPaperEdge('Test page printed');
      else if (!isPrintStopped(error)) showPrinterError('Could not print', error);
    }
    setWaiting(false);
    deleteQuietly(uri);
    working.current = false;
    setBusy(null);
  }

  async function printerCheck() {
    if (working.current) return;
    working.current = true;
    setBusy('check');
    try {
      await thermalPrinter.printTestPage();
      Alert.alert('Printer info page', 'The printer is printing a page about itself, with its own settings.');
    } catch (error) {
      showPrinterError('Could not print', error);
    }
    working.current = false;
    setBusy(null);
  }

  async function changeAutoOff(value: AutoOff) {
    const before = pickedAutoOff;
    setPickedAutoOff(value);
    try {
      await thermalPrinter.setAutoOff(Number(value));
      // Ask the printer what it is set to now: not every printer takes this setting.
      const now = await thermalPrinter.getPrinterInfo();
      const kept = printerAutoOff(now.autoOff);
      if (kept && kept !== value) {
        setPickedAutoOff(before);
        Alert.alert('Setting not changed', 'The printer kept its own switch-off time.');
      } else {
        toast({ message: kept ? 'Saved in the printer.' : 'Sent to the printer.', tone: 'success' });
      }
    } catch (error) {
      setPickedAutoOff(before);
      showPrinterError('Could not change the setting', error);
    }
  }

  // Only Seznik printers are listed, and only the picked family once one is picked. "Show every device" lifts it.
  const shown = (device: PrinterDevice) => {
    if (showAll) return true;
    const found = deviceFamily(device);
    return found !== null && (family === null || found === family);
  };
  const pairedAddresses = new Set(paired.map((device) => device.address));
  const shownPaired = paired.filter(shown);
  const newNearby = nearby.filter((device) => !pairedAddresses.has(device.address) && shown(device));
  const hiddenCount = paired.length + nearby.filter((device) => !pairedAddresses.has(device.address)).length - shownPaired.length - newNearby.length;
  const listed = [...shownPaired, ...newNearby];
  // What is on screen follows the printers actually listed: other Bluetooth devices nearby are not "found" printers.
  const state: ConnectState = phase === 'searching' && listed.length ? 'found' : phase === 'found' && !listed.length ? 'timeout' : phase;
  const paper = usePaperSetup();
  const autoOff = pickedAutoOff ?? printerAutoOff(info?.autoOff);
  const battery = batteryLabel(info);
  const byAddress = new Map([...paired, ...nearby].map((device) => [device.address, device]));
  const hint = state === 'failed' && failure ? failure : HINT_COPY[state];
  const headline = statusLine(state, listed.length, connected?.name ?? null);
  const subline =
    state === 'connected' ? (battery ? `Ready to print · Battery ${battery}` : 'Ready to print.') : state === 'searching' || state === 'connecting' ? null : hint;
  const connectedDevice = connected ? byAddress.get(connected.address) : undefined;
  const connectedFamily = connected ? printerFamily(connected.model ?? connectedDevice?.model, connectedDevice?.btName, connected.name) : null;
  // The photo is of the printer in use: the one connecting or connected, else the model picked or found.
  const target = connectingTo ? byAddress.get(connectingTo) : undefined;
  const foundFamilies = new Set(listed.map(deviceFamily).filter((f) => f !== null));
  const heroFamily: SeznikFamily | null =
    (target && deviceFamily(target)) ?? (connectedFamily === 'a4-lite' || connectedFamily === 'a4-hd' ? connectedFamily : null) ?? family ?? (foundFamilies.size === 1 ? [...foundFamilies][0] : null);
  const familyWord = family ? familyLabel(family) : 'Seznik';

  const searchable = state === 'failed' || state === 'timeout' || state === 'idle' || (state === 'found' && phase === 'found');
  const searchLabel = state === 'failed' ? 'Try again' : state === 'idle' ? 'Search' : 'Search again';

  return (
    <Screen title="Connect printer" eyebrow="Bluetooth" tabBar={false} backdrop="quiet">
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="small">{unavailableMessage()}</ThemedText>
        </View>
      ) : null}

      <PrinterHero family={heroFamily} state={state} headline={headline} subline={subline} searchLabel={searchable ? searchLabel : null} onSearch={() => void search('tap')} onHelp={state === 'timeout' ? showHelp : undefined} />

      {connected ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} layout={LinearTransition.duration(Motion.change.duration)} style={controlStyles.card}>
          <View style={styles.infoRow}>
            <InfoTile label="Battery" value={battery ?? '—'} icon="battery-half" />
            <InfoTile label="Firmware" value={info?.version ?? '—'} icon="layers" />
            <InfoTile label="Paper" value={paperName(paper)} icon="document-text" />
          </View>
          <PaperPicker showLength={false} />
          <PrimaryButton
            label={busy === 'print' ? 'Printing test page…' : 'Print an A4 test page'}
            icon="print"
            live={busy === 'print'}
            onPress={() => void printA4Test()}
            disabled={Boolean(busy)}
          />
          {waiting ? (
            <RevealOnMount style={controlStyles.card} accessibilityLiveRegion="polite">
              <ThemedText type="smallBold">Put in a sheet of paper</ThemedText>
              <PrimaryButton label="Stop" variant="secondary" compact onPress={() => void thermalPrinter.cancelPrint()} />
            </RevealOnMount>
          ) : null}
          <SettingGroup title="Switch off when idle for" note="Saves battery between prints.">
            <Segmented<AutoOff | ''>
              options={[
                { value: '10', label: '10 min' },
                { value: '30', label: '30 min' },
                { value: '60', label: '1 hour' },
              ]}
              value={autoOff}
              onChange={(value) => void (value && changeAutoOff(value))}
            />
          </SettingGroup>
          <View style={styles.row}>
            <PrimaryButton
              label={busy === 'check' ? 'Sending…' : 'Printer info page'}
              variant="secondary"
              compact
              onPress={() => void printerCheck()}
              disabled={Boolean(busy)}
              style={styles.flex}
            />
            <PrimaryButton label="Disconnect" variant="danger" compact onPress={() => void disconnect()} style={styles.flex} />
          </View>
        </Animated.View>
      ) : null}

      {available ? (
        <>
          {shownPaired.length || !newNearby.length ? (
            <DeviceSection
              title={`Your ${familyWord} printers`}
              empty={`No ${familyWord} printer paired yet. Turn it on and search, or pair it in Bluetooth settings.`}
              devices={shownPaired}
              connected={connected}
              connectingTo={connectingTo}
              onConnect={(device) => void connect(device)}
            />
          ) : null}
          {newNearby.length ? (
            <DeviceSection
              title={shownPaired.length ? 'Nearby' : 'Found nearby'}
              devices={newNearby}
              connected={connected}
              connectingTo={connectingTo}
              onConnect={(device) => void connect(device)}
            />
          ) : null}
          {/* With printers in the list the question is already answered; it stays open for whoever wants the other model. */}
          {connected ? null : listed.length && !otherModel ? (
            <PrimaryButton label="I have another model" variant="ghost" compact onPress={() => setOtherModel(true)} />
          ) : (
            <FamilyPicker value={family} onChange={chooseFamily} />
          )}
          {hiddenCount > 0 || showAll ? (
            <PrimaryButton
              label={showAll ? 'Show only Seznik printers' : `Not listed? Show every Bluetooth device (${hiddenCount} more)`}
              variant="ghost"
              compact
              onPress={() => setShowAll((value) => !value)}
            />
          ) : null}
          <PrimaryButton label="Open Bluetooth settings" icon="settings" variant="ghost" onPress={() => void openBluetoothSettings()} />
        </>
      ) : null}

      <PrintFromAnyApp />

      <RemotePrintSettings />

      {/* Printer help: thermal paper is not permanent (same notice as before official prints). */}
      <ThermalPaperCard />
    </Screen>
  );
}

function DeviceSection({
  title,
  empty,
  devices,
  connected,
  connectingTo,
  onConnect,
}: {
  title: string;
  empty?: string;
  devices: PrinterDevice[];
  connected: ConnectedPrinter | null;
  connectingTo: string | null;
  onConnect: (device: PrinterDevice) => void;
}) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {devices.length === 0 && empty ? (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      ) : null}
      {devices.map((device, index) => {
        const isConnected = connected?.address === device.address;
        const isConnecting = connectingTo === device.address;
        const family = deviceFamily(device);
        const detail = [
          // A4 Lite or A4 HD, from the Bluetooth name.
          familyLabel(family),
          device.btName && device.btName !== device.name ? device.btName : null,
          // Enough to tell two of the same model apart.
          device.address.slice(-5),
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <Animated.View
            key={device.address}
            entering={FadeIn.delay(index * 40).duration(Motion.enterMs)}
            layout={LinearTransition.duration(Motion.change.duration)}>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`${device.name}. ${isConnected ? 'Connected' : isConnecting ? 'Connecting' : 'Tap to connect'}`}
              accessibilityState={{ disabled: Boolean(connectingTo) || isConnected, busy: isConnecting }}
              onPress={() => onConnect(device)}
              disabled={Boolean(connectingTo) || isConnected}
              style={[styles.device, isConnected && styles.deviceConnected, family && !isConnected && styles.deviceLikely]}>
              {family ? (
                <PrinterPhoto family={family} width={76} height={52} style={isConnected ? styles.devicePhotoOn : undefined} />
              ) : (
                <View style={[styles.deviceIcon, isConnected && styles.deviceIconOn]}>
                  <AppIcon
                    name="print"
                    size={22}
                    color={isConnected ? Colors.light.onPrimary : Colors.light.text}
                    accent={isConnected ? Colors.light.onPrimary : Colors.light.primaryInk}
                  />
                </View>
              )}
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={2}>
                  {device.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {detail}
                </ThemedText>
              </View>
              {isConnecting ? (
                <ActivityIndicator color={Colors.light.primaryInk} />
              ) : isConnected ? (
                <View style={styles.pillOn}>
                  <AppIcon name="checkmark-circle" size={16} color={Colors.light.primaryInk} />
                  <ThemedText type="smallBold" themeColor="primaryDark">
                    Connected
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.pill}>
                  <ThemedText type="smallBold" style={styles.pillText}>
                    Connect
                  </ThemedText>
                </View>
              )}
            </AnimatedPressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** The two Seznik printers, as big buttons with their photos. Picking one lists only that printer's devices. */
function FamilyPicker({ value, onChange }: { value: SeznikFamily | null; onChange: (family: SeznikFamily) => void }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">Which printer do you have?</ThemedText>
      <View style={styles.familyRow}>
        {SEZNIK_FAMILIES.map((item) => {
          const on = value === item;
          return (
            <AnimatedPressable
              key={item}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${familyLabel(item)}. Bluetooth names start with ${FAMILY_NAME_HINT[item]}`}
              onPress={() => onChange(item)}
              style={[styles.familyCard, on && styles.familyCardOn]}>
              <PrinterPhoto family={item} width={132} height={72} />
              <View style={styles.familyText}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {familyLabel(item)}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {FAMILY_NAME_HINT[item]}
                </ThemedText>
              </View>
              <View style={[styles.familyCheck, on && styles.familyCheckOn]}>
                {on ? <AppIcon name="checkmark" size={14} color={Colors.light.onPrimary} /> : null}
              </View>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
}

/** The printer in Android's own Print menu. The phone decides if it is on there, so this opens the phone's settings. */
function PrintFromAnyApp() {
  const state = usePrintServiceState();
  // No print menu on this phone, or an app version from before this.
  if (state === 'unsupported') return null;
  const text =
    state === 'on'
      ? 'On. In Chrome, Gallery or Docs, choose Print, then your printer.'
      : state === 'off'
        ? 'Off. Tap here, then turn on Seznik A4.'
        : 'Tap here and check that Seznik A4 is on.';
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`Print from any app. ${text}`}
      accessibilityHint="Opens the phone's print settings"
      onPress={openPrintSettings}
      style={controlStyles.card}>
      <View style={styles.remoteHead}>
        <AppIcon name="print" size={22} color={Colors.light.text} accent={Colors.light.primaryInk} />
        <View style={styles.flex}>
          <ThemedText type="smallBold">Print from any app</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {text}
          </ThemedText>
        </View>
        <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
      </View>
    </AnimatedPressable>
  );
}

function openPrintSettings() {
  if (thermalPrinter.openPrintSettings()) return;
  Alert.alert('Open the print settings', 'In the phone’s Settings, search for Printing, then turn on Seznik A4.');
}

/** Print from anywhere: the settings on Plus, a locked card that opens the Plus screen on Free. */
function RemotePrintSettings() {
  const inbox = useRemotePrintInbox();
  const sync = useSync();
  if (sync.user && !planAllows(sync.user.plan, 'print_anywhere')) {
    return (
      <AnimatedPressable
        accessibilityLabel="Print from anywhere, a Professional feature. See Professional"
        onPress={() => router.push('/plus' as Href)}
        style={controlStyles.card}>
        <View style={styles.remoteHead}>
          <AppIcon name="cloud" size={22} color={Colors.light.text} accent={Colors.light.primaryInk} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">Print from anywhere</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              With Professional, your other phones and browsers can print here.
            </ThemedText>
          </View>
          <PlusTag />
        </View>
      </AnimatedPressable>
    );
  }
  if (!inbox.available) return null;
  const waiting = inbox.jobs.length;
  return (
    <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
      <View style={styles.remoteHead}>
        <AppIcon name="cloud" size={22} color={Colors.light.text} accent={Colors.light.primaryInk} />
        <View style={styles.flex}>
          <ThemedText type="smallBold">Print from anywhere</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Your other phones and browsers see this printer and can print on it while the app is open here.
          </ThemedText>
        </View>
      </View>
      <SettingGroup
        title="Auto-print jobs from my devices"
        note={inbox.autoPrint ? 'Jobs print as soon as they arrive, if the printer is connected.' : 'You tap Print on each job first.'}>
        <Segmented
          options={[
            { value: 'off', label: 'Ask first' },
            { value: 'on', label: 'Auto-print' },
          ]}
          value={inbox.autoPrint ? 'on' : 'off'}
          onChange={(value) => void setAutoPrint(value === 'on')}
        />
      </SettingGroup>
      {waiting ? (
        <ThemedText type="caption" themeColor="primaryDark">
          {waiting === 1 ? '1 job is waiting.' : `${waiting} jobs are waiting.`}
        </ThemedText>
      ) : null}
    </Animated.View>
  );
}

function InfoTile({ label, value, icon }: { label: string; value: string; icon: 'battery-half' | 'layers' | 'document-text' }) {
  return (
    <View style={styles.infoTile}>
      <AppIcon name={icon} size={22} color={Colors.light.text} />
      <ThemedText type="smallBold" numberOfLines={1}>
        {value}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

/** "Looking for your printer…", "Found 2 printers", "Connected to A80-1234". */
function statusLine(state: ConnectState, found: number, name: string | null) {
  switch (state) {
    case 'searching':
      return found ? `Found ${found} printer${found === 1 ? '' : 's'}…` : 'Looking for your printer…';
    case 'found':
      return found ? `Found ${found} printer${found === 1 ? '' : 's'}` : 'Pick your printer below';
    case 'connecting':
      return 'Connecting…';
    case 'connected':
      return `Connected to ${name ?? 'your printer'}`;
    case 'failed':
      return "Couldn't reach the printer";
    case 'timeout':
      return 'No printer found yet';
    default:
      return 'Ready when your printer is';
  }
}

function showHelp() {
  Alert.alert(
    "Can't find your printer?",
    '1. Turn the printer on and wait for its light.\n2. Keep it within 2 metres of the phone.\n3. Make sure no other phone is connected to it.\n4. Pair it once in the phone’s Bluetooth settings, then come back.\n\nGood to know: thermal prints fade with time, heat, light and plastic sleeves. For papers you must keep, use Seznik long-life paper or make a photocopy.'
  );
}

function showPrinterError(title: string, error: unknown) {
  const message = error instanceof Error ? error.message : 'Try again.';
  const needsSettings = /allow nearby devices|allow location/i.test(message);
  showError(
    title,
    error,
    'Try again.',
    needsSettings
      ? [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ]
      : undefined
  );
}

async function openBluetoothSettings() {
  if (Platform.OS !== 'android') return;
  try {
    await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
  } catch {
    await Linking.openSettings();
  }
}

const styles = themedStyles(() =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignSelf: 'stretch',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  section: {
    gap: 10,
  },
  device: {
    minHeight: 72,
    backgroundColor: Colors.light.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    boxShadow: Glass.shadow,
  },
  deviceLikely: {
    borderColor: Glass.solidBorder,
  },
  deviceConnected: {
    backgroundColor: Colors.light.backgroundElement,
    borderColor: Colors.light.primaryInk,
  },
  deviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceIconOn: {
    backgroundColor: Colors.light.primarySolid,
  },
  pill: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: Colors.light.primarySolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    color: Colors.light.onPrimary,
  },
  pillOn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  familyRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  familyCard: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    padding: 10,
    paddingBottom: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    boxShadow: Glass.shadow,
  },
  familyCardOn: {
    borderColor: Colors.light.primaryInk,
    backgroundColor: Colors.light.backgroundElement,
  },
  familyText: {
    alignItems: 'center',
    gap: 2,
  },
  familyCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
  },
  familyCheckOn: {
    borderColor: Colors.light.primaryInk,
    backgroundColor: Colors.light.primarySolid,
  },
  devicePhotoOn: {
    borderWidth: 2,
    borderColor: Colors.light.primaryInk,
  },
  remoteHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  infoTile: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: Colors.light.background,
  },
})
);
