import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NumberField } from '@/components/form/number-field';
import { Segmented, SettingGroup, Stepper, controlStyles } from '@/components/print-controls';
import { PAPER_KINDS } from '@/components/paper-picker';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';
import { Alert, showError } from '@/lib/dialog';
import {
  LIMITS,
  NO_CALIBRATION,
  PAPER_KIND_OPTIONS,
  calibrationFrom,
  calibrationHtml,
  isCalibrated,
  measuredProblem,
  type Calibration,
  type Measured,
  type PaperKind,
  type PaperSetup,
} from '@/lib/printer/paper';
import { getPaperSetup, savePaperSetup, usePaperSetup } from '@/lib/printer/paper-store';
import { loadPrintSettings, nativePrintOptions } from '@/lib/printer/settings';
import { A4_POINTS } from '@/lib/printer/test-page';
import { usePrinterStatus } from '@/lib/printer/use-printer';
import { addPrintProgressListener, isPrintStopped, thermalPrinter } from 'thermal-printer';

type Busy = 'learn' | 'page' | 'check';

const NOTHING: Measured = { top: 0, left: 0, length: 0 };

/** Prints the calibration page as an upright A4 page with exactly this setup. */
async function printPage(setup: PaperSetup, checked: boolean) {
  const { uri } = await Print.printToFileAsync({
    html: calibrationHtml(setup.kind, checked, setup.size),
    width: A4_POINTS.width,
    height: A4_POINTS.height,
  });
  let failure: unknown = null;
  try {
    const settings = await loadPrintSettings('document', { paper: 'roll', content: 'text', orientation: 'portrait', mirrored: false });
    await thermalPrinter.printFile(uri, nativePrintOptions(settings, { ...setup, rollLength: 'a4' }));
  } catch (error) {
    failure = error ?? new Error('Try again.');
  }
  try {
    new File(uri).delete();
  } catch {
    // A left-over file in the cache does no harm.
  }
  if (failure) throw failure;
}

/** Fits the print to the paper in the printer: find the sheet edge, print a page, measure it, check it. */
export default function CalibrateScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const setup = usePaperSetup();
  const status = usePrinterStatus();
  const [kind, setKind] = useState<PaperKind>(() => (params.kind === 'sheet' || params.kind === 'mark' || params.kind === 'roll' ? params.kind : getPaperSetup().kind));
  const [measured, setMeasured] = useState<Measured>(NOTHING);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [waiting, setWaiting] = useState(false);
  const working = useRef(false);
  const sheet = kind !== 'roll';
  const calibration = setup.calibration[kind];
  const steps = sheet ? { print: 2, measure: 3, tune: 4 } : { print: 1, measure: 2, tune: 3 };

  useEffect(() => {
    const subscription = addPrintProgressListener((progress) => setWaiting(!progress.done && progress.waiting === true));
    return () => subscription.remove();
  }, []);

  async function run(what: Busy, action: () => Promise<void>, failure = 'Could not print') {
    if (working.current) return;
    working.current = true;
    setBusy(what);
    try {
      await action();
    } catch (error) {
      if (!isPrintStopped(error)) showError(failure, error, 'Try again.');
    }
    working.current = false;
    setBusy(null);
    setWaiting(false);
  }

  function save(next: Calibration) {
    return savePaperSetup({ kind, calibration: { ...getPaperSetup().calibration, [kind]: next } });
  }

  function findEdge() {
    void run('learn', async () => {
      const mark = kind === 'mark';
      const result = await thermalPrinter.learnSheets(mark);
      const name = mark ? 'black mark' : 'sheet edge';
      Alert.alert(
        result === 'found' ? 'Check the paper' : 'Did it get there?',
        `${result === 'found' ? `The printer says it found the ${name}.` : `The printer did not say if it found the ${name}.`} ${mark ? 'Is the tear line at the tear bar?' : 'Has the sheet moved to its end?'} If it stopped half way, tap Keep looking.`,
        [
          { text: 'Keep looking', onPress: () => findEdge() },
          { text: 'Yes, it is there', style: 'cancel' },
        ]
      );
    }, 'Could not find it');
  }

  function printUncalibrated() {
    void run('page', () => printPage({ ...getPaperSetup(), kind, calibration: { ...getPaperSetup().calibration, [kind]: NO_CALIBRATION } }, false));
  }

  function saveMeasured() {
    const problem = measuredProblem(measured, kind);
    if (problem) {
      Alert.alert('Check the numbers', problem);
      return;
    }
    void run('check', async () => {
      await save(calibrationFrom(measured, kind));
      await printPage({ ...getPaperSetup(), kind }, true);
    });
  }

  function printCheck() {
    void run('check', () => printPage({ ...getPaperSetup(), kind }, true));
  }

  const disabled = !status.connected || busy !== null;

  return (
    <Screen title="Calibrate paper" subtitle="Fit the print to the paper in your printer. You need a ruler." tabBar={false} backdrop="flat">
      {!status.connected ? (
        <View style={controlStyles.card}>
          <ThemedText type="smallBold">Connect your printer first</ThemedText>
          <PrimaryButton label="Connect printer" icon="bluetooth" onPress={() => router.push('/connect' as Href)} />
        </View>
      ) : null}
      {waiting ? (
        <RevealOnMount top style={[controlStyles.card, styles.waiting]} accessibilityLiveRegion="polite">
          <ThemedText type="smallBold">Put in the next sheet</ThemedText>
          <PrimaryButton label="Stop" variant="secondary" compact onPress={() => void thermalPrinter.cancelPrint()} />
        </RevealOnMount>
      ) : null}

      <View style={controlStyles.card}>
        <SettingGroup title="Paper in the printer">
          <Segmented
            options={PAPER_KINDS}
            value={kind}
            onChange={(next) => {
              if (busy) return;
              setKind(next);
              setMeasured(NOTHING);
            }}
          />
        </SettingGroup>
      </View>

      {sheet ? (
        <View style={controlStyles.card}>
          <SettingGroup title={kind === 'mark' ? '1. Find the black mark' : '1. Find the sheet edge'} note={kind === 'mark' ? 'The paper moves to its next black mark and stops at the tear line. Do this when you put in new paper.' : 'Put in a sheet. The printer moves it until it finds the end of the sheet.'}>
            <PrimaryButton label={busy === 'learn' ? 'Finding…' : kind === 'mark' ? 'Find the black mark' : 'Find the sheet edge'} variant="secondary" icon="document-text" disabled={disabled} onPress={findEdge} />
          </SettingGroup>
        </View>
      ) : null}

      <View style={controlStyles.card}>
        <SettingGroup title={`${steps.print}. Print the calibration page`} note="It has lines marked A, B and C to measure.">
          <PrimaryButton label={busy === 'page' ? 'Printing…' : 'Print calibration page'} icon="print" live={busy === 'page'} disabled={disabled} onPress={printUncalibrated} />
        </SettingGroup>
      </View>

      <View style={controlStyles.card}>
        <SettingGroup title={`${steps.measure}. Measure it with a ruler`} note="Type millimetres, for example 21.5.">
          {sheet ? (
            <NumberField label="Top edge of the paper to line A" hint="Should be 20 mm" placeholder="20" max={400} value={measured.top} onChange={(top) => setMeasured((m) => ({ ...m, top }))} />
          ) : null}
          <NumberField label="Left edge of the paper to line B" hint="Should be 20 mm" placeholder="20" max={400} value={measured.left} onChange={(left) => setMeasured((m) => ({ ...m, left }))} />
          <NumberField label="Line A to line C" hint="Should be 200 mm" placeholder="200" max={400} value={measured.length} onChange={(length) => setMeasured((m) => ({ ...m, length }))} />
          <PrimaryButton label={busy === 'check' ? 'Printing…' : 'Save and print a check page'} icon="checkmark" live={busy === 'check'} disabled={disabled} onPress={saveMeasured} />
        </SettingGroup>
      </View>

      <View style={controlStyles.card}>
        <SettingGroup
          title={`${steps.tune}. Fine adjustment`}
          note={isCalibrated(calibration) ? 'Used for every print on this paper.' : 'Not calibrated yet. Prints use the normal position.'}>
          {sheet ? (
            <Adjust title="Move down" unit="mm, minus moves up" value={calibration.topMm} step={0.5} range={LIMITS.topMm} onChange={(topMm) => void save({ ...calibration, topMm })} />
          ) : null}
          <Adjust title="Move right" unit="mm, minus moves left" value={calibration.leftMm} step={0.5} range={LIMITS.leftMm} onChange={(leftMm) => void save({ ...calibration, leftMm })} />
          <Adjust title="Print length" unit="percent, 100 is normal" value={calibration.lengthPct} step={0.2} range={LIMITS.lengthPct} onChange={(lengthPct) => void save({ ...calibration, lengthPct })} />
          <PrimaryButton label="Print a check page" variant="secondary" icon="print" disabled={disabled} onPress={printCheck} />
          {isCalibrated(calibration) ? <PrimaryButton label="Reset calibration" variant="secondary" compact disabled={busy !== null} onPress={() => void save(NO_CALIBRATION)} /> : null}
        </SettingGroup>
      </View>
    </Screen>
  );
}

function Adjust({ title, unit, value, step, range, onChange }: { title: string; unit: string; value: number; step: number; range: { min: number; max: number }; onChange: (value: number) => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {unit}
        </ThemedText>
      </View>
      <Stepper label={title} value={value} min={range.min} max={range.max} step={step} onChange={onChange} />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    waiting: { borderColor: Colors.light.primary },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    flex: { flex: 1, gap: 2 },
  })
);
