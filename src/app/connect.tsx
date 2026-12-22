import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Vibration, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { type RadarState } from '@/components/bluetooth-radar';
import { ConnectScene } from '@/components/connect-scene';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThermalPaperCard } from '@/components/thermal-notice';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { nativePrintOptions, loadPrintSettings } from '@/lib/printer/settings';
import { createA4TestPdf } from '@/lib/printer/test-page';
import { batteryLabel } from '@/lib/printer/use-printer';
import { familyLabel, printerFamily, printerPhoto } from '@/lib/printer/models';
import { PrinterPhoto } from '@/components/printer-photo';
import { setAutoPrint, useRemotePrintInbox } from '@/lib/remote-print/inbox';
import {
  addConnectionListener,
  addPrinterDeviceListener,
  isThermalPrinterAvailable,
  thermalPrinter,
  unavailableMessage,
  type ConnectedPrinter,
  type PrinterDevice,
  type PrinterInfo,
} from 'thermal-printer';

const SEARCH_TIMEOUT_MS = 20000;

const HINT_COPY: Record<RadarState, string> = {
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
  const [state, setState] = useState<RadarState>(() => (thermalPrinter.isConnected() ? 'connected' : 'idle'));
  const [connectingTo, setConnectingTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [info, setInfo] = useState<PrinterInfo | null>(null);
  const [busy, setBusy] = useState<'print' | 'check' | null>(null);
  const [autoOff, setAutoOff] = useState<'10' | '30' | '60'>('30');
  const searchRun = useRef(0);
  const { height: windowHeight } = useWindowDimensions();

  const loadPaired = useCallback(async () => {
    if (!available) return [] as PrinterDevice[];
    try {
      const list = await thermalPrinter.getPairedPrinters();
      setPaired(list);
      return list;
    } catch (error) {
      showPrinterError('Could not read Bluetooth devices', error);
      return [];
    }
  }, [available]);

  const search = useCallback(async () => {
    if (!available) {
      Alert.alert('Install the app build', unavailableMessage());
      return;
    }
    const run = ++searchRun.current;
    setFailure(null);
    setNearby([]);
    setState('searching');
    const list = await loadPaired();
    const stop = setTimeout(() => {
      if (searchRun.current !== run) return;
      void thermalPrinter.stopScan();
      setState((current) => (current === 'searching' ? 'timeout' : current));
    }, SEARCH_TIMEOUT_MS);
    try {
      await thermalPrinter.scan();
    } catch (error) {
      if (searchRun.current === run) {
        clearTimeout(stop);
        setState(list.length ? 'found' : 'failed');
        setFailure(error instanceof Error ? error.message : null);
        showPrinterError('Could not search', error);
        return;
      }
    }
    clearTimeout(stop);
    if (searchRun.current !== run) return;
    setState((current) => {
      if (current !== 'searching') return current;
      return list.length ? 'found' : 'timeout';
    });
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
        setState((value) => (value === 'searching' || value === 'timeout' ? 'found' : value));
      });
      if (current) {
        setState('connected');
        void loadPaired();
      } else {
        void search();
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
      if (!next) {
        setInfo(null);
        setState((value) => (value === 'connected' ? 'found' : value));
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!connected) return;
    thermalPrinter.getPrinterInfo().then(setInfo).catch(() => setInfo(null));
  }, [connected]);

  async function connect(device: PrinterDevice) {
    if (connectingTo) return;
    searchRun.current += 1;
    void thermalPrinter.stopScan();
    setConnectingTo(device.address);
    setFailure(null);
    setState('connecting');
    try {
      const name = await thermalPrinter.connect(device.address);
      setConnected({ name: name || device.name, address: device.address, model: device.model });
      setState('connected');
      Vibration.vibrate(30);
    } catch (error) {
      setConnected(thermalPrinter.getConnectedPrinter());
      setState('failed');
      setFailure(error instanceof Error ? error.message : null);
    } finally {
      setConnectingTo(null);
    }
  }

  async function disconnect() {
    try {
      await thermalPrinter.disconnect();
    } catch (error) {
      showPrinterError('Could not disconnect', error);
    }
    setConnected(thermalPrinter.getConnectedPrinter());
    setInfo(null);
    setState(thermalPrinter.isConnected() ? 'connected' : 'found');
  }

  async function printA4Test() {
    if (busy) return;
    setBusy('print');
    try {
      const uri = await createA4TestPdf(connected?.name ?? null);
      const settings = await loadPrintSettings('document');
      await thermalPrinter.printFile(uri, nativePrintOptions(settings));
      Alert.alert('Test page printed', 'All four black corners and the frame should be on the paper.');
    } catch (error) {
      showPrinterError('Could not print', error);
    } finally {
      setBusy(null);
    }
  }

  async function printerCheck() {
    if (busy) return;
    setBusy('check');
    try {
      await thermalPrinter.printTestPage();
      Alert.alert('Printer check page', 'The printer is printing its own check page.');
    } catch (error) {
      showPrinterError('Could not print', error);
    } finally {
      setBusy(null);
    }
  }

  async function changeAutoOff(value: '10' | '30' | '60') {
    setAutoOff(value);
    try {
      await thermalPrinter.setAutoOff(Number(value));
    } catch (error) {
      showPrinterError('Could not change the setting', error);
    }
  }

  const pairedAddresses = new Set(paired.map((device) => device.address));
  const newNearby = nearby.filter((device) => !pairedAddresses.has(device.address));
  const blips = [...paired.filter((device) => device.likelyPrinter), ...newNearby].map((device) => ({
    id: device.address,
    label: device.name,
    likely: device.likelyPrinter,
  }));
  const battery = batteryLabel(info);
  const byAddress = new Map([...paired, ...nearby].map((device) => [device.address, device]));
  const hint = state === 'failed' && failure ? failure : HINT_COPY[state];
  const headline = statusLine(state, blips.length, connected?.name ?? null);
  const subline =
    state === 'connected' ? (battery ? `Ready to print · Battery ${battery}` : 'Ready to print.') : state === 'searching' || state === 'connecting' ? null : hint;
  const sceneHeight = Math.round(Math.min(420, Math.max(260, windowHeight * 0.42)));
  const connectedDevice = connected ? byAddress.get(connected.address) : undefined;
  const family = connected ? printerFamily(connected.model ?? connectedDevice?.model, connectedDevice?.btName ?? connected.name) : null;
  const photo = printerPhoto(family);

  return (
    <Screen title="Connect printer" eyebrow="Bluetooth" tabBar={false} backdrop="quiet">
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="small">{unavailableMessage()}</ThemedText>
        </View>
      ) : null}

      <View style={styles.hero}>
        <ConnectScene
          state={state}
          height={sceneHeight}
          blips={state === 'connected' ? [] : blips}
          onBlip={(id) => {
            const device = byAddress.get(id);
            if (device) void connect(device);
          }}
        />
        <Animated.View key={`${state}-${headline}`} entering={FadeIn.duration(Motion.enterMs)} style={styles.statusBlock}>
          <ThemedText type="subheading" style={styles.center} accessibilityLiveRegion="polite" accessibilityRole="text">
            {headline}
          </ThemedText>
          {subline ? (
            <ThemedText
              type={state === 'connected' ? 'smallBold' : 'small'}
              themeColor={state === 'connected' ? 'primaryDark' : 'textSecondary'}
              style={styles.center}>
              {subline}
            </ThemedText>
          ) : null}
        </Animated.View>
        {state === 'failed' || state === 'timeout' || state === 'idle' ? (
          <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.row}>
            <PrimaryButton
              label={state === 'failed' ? 'Try again' : state === 'idle' ? 'Search' : 'Search again'}
              icon="search"
              onPress={() => void search()}
              style={styles.flex}
            />
            {state === 'timeout' ? (
              <PrimaryButton label="Help" icon="help-circle" variant="secondary" onPress={showHelp} style={styles.flex} />
            ) : null}
          </Animated.View>
        ) : null}
      </View>

      {connected ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} layout={LinearTransition.duration(Motion.change.duration)} style={controlStyles.card}>
          {photo ? (
            <View style={styles.photoRow}>
              <PrinterPhoto family={family} width={150} label={`${familyLabel(family)} printer`} />
              <View style={styles.flex}>
                <ThemedText type="caption" themeColor="textSecondary">
                  Seznik
                </ThemedText>
                <ThemedText type="subheading">{familyLabel(family)}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {connected.name ?? connected.address}
                </ThemedText>
              </View>
            </View>
          ) : null}
          <View style={styles.infoRow}>
            <InfoTile label="Battery" value={battery ?? '—'} icon="battery-half" />
            <InfoTile label="Firmware" value={info?.version ?? '—'} icon="layers" />
            <InfoTile label="Paper" value="216 mm roll" icon="document-text" />
          </View>
          <PrimaryButton
            label={busy === 'print' ? 'Printing test page…' : 'Print an A4 test page'}
            icon="print"
            live={busy === 'print'}
            onPress={() => void printA4Test()}
            disabled={Boolean(busy)}
          />
          <SettingGroup title="Switch off when idle for" note="Saves battery between prints.">
            <Segmented
              options={[
                { value: '10', label: '10 min' },
                { value: '30', label: '30 min' },
                { value: '60', label: '1 hour' },
              ]}
              value={autoOff}
              onChange={(value) => void changeAutoOff(value)}
            />
          </SettingGroup>
          <View style={styles.row}>
            <PrimaryButton
              label={busy === 'check' ? 'Sending…' : 'Printer check page'}
              variant="secondary"
              onPress={() => void printerCheck()}
              disabled={Boolean(busy)}
              style={styles.flex}
            />
            <PrimaryButton label="Disconnect" variant="danger" onPress={() => void disconnect()} style={styles.flex} />
          </View>
        </Animated.View>
      ) : null}

      {available ? (
        <>
          <DeviceSection
            title="Your paired printers"
            empty="No paired devices yet. Pair the printer in Bluetooth settings, or search nearby."
            devices={paired}
            connected={connected}
            connectingTo={connectingTo}
            onConnect={(device) => void connect(device)}
          />
          {newNearby.length ? (
            <DeviceSection
              title="Nearby"
              devices={newNearby}
              connected={connected}
              connectingTo={connectingTo}
              onConnect={(device) => void connect(device)}
            />
          ) : null}
          <PrimaryButton label="Open Bluetooth settings" icon="settings" variant="ghost" onPress={() => void openBluetoothSettings()} />
        </>
      ) : null}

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
        const family = device.likelyPrinter ? printerFamily(device.model, device.btName) : null;
        const photo = printerPhoto(family);
        const detail = [
          // Printer family (A4 Lite, A4 HD, label printer), only for devices that look like printers.
          familyLabel(family),
          device.btName && device.btName !== device.name ? device.btName : null,
          device.address,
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
              style={[styles.device, isConnected && styles.deviceConnected, device.likelyPrinter && !isConnected && styles.deviceLikely]}>
              {photo ? (
                <PrinterPhoto family={family} width={64} style={isConnected ? styles.devicePhotoOn : undefined} />
              ) : (
                <View style={[styles.deviceIcon, isConnected && styles.deviceIconOn]}>
                  <AppIcon
                    name="print"
                    size={22}
                    color={isConnected ? Colors.light.white : Colors.light.text}
                    accent={isConnected ? Colors.light.white : Colors.light.primaryInk}
                  />
                </View>
              )}
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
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
                  <ThemedText type="smallBold" themeColor="primaryDark">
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

/** Print from anywhere: shown only when Cloud is on and the plan includes it. */
function RemotePrintSettings() {
  const inbox = useRemotePrintInbox();
  if (!inbox.available) return null;
  const waiting = inbox.jobs.length;
  return (
    <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
      <View style={styles.remoteHead}>
        <AppIcon name="cloud" size={22} color={Colors.light.text} accent={Colors.light.primaryInk} />
        <View style={styles.flex}>
          <ThemedText type="smallBold">Print from anywhere</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Send a page from the website or another phone with “Send to my phone”. It prints here while the app is open.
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
function statusLine(state: RadarState, found: number, name: string | null) {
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
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  statusBlock: {
    gap: 4,
    paddingHorizontal: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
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
    backgroundColor: Colors.light.primaryInk,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: Glass.greenFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillOn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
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
