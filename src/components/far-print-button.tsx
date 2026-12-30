import { type Href, router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { photoForPdf, readBytes } from '@/lib/convert/phone-files';
import { choose, showError, toast, withLoading } from '@/lib/dialog';
import { canPrintNow, deviceName, jobEnded, printTargets, targetLine, watchJob } from '@/lib/far-print';
import { planAllows } from '@/lib/plan';
import type { PrintJob } from '@/lib/sync/core/print-jobs';
import { syncController, useSync } from '@/lib/sync/manager';

type Props = {
  uri: string | null;
  title: string;
  copies: number;
  /** 1-based pages to print, or null for all of them. */
  pages: number[] | null;
  disabled?: boolean;
  /** Runs before anything is sent (the thermal-paper notice). */
  before: () => Promise<boolean>;
  /** False while this phone prints: only the state of a page already sent stays. */
  offer: boolean;
  /** The Print button, on the same row. */
  children: ReactNode;
};

async function pdfOf(uri: string, pages: number[] | null, title: string): Promise<Uint8Array> {
  const bytes = await readBytes(uri);
  const isPdf = String.fromCharCode(...bytes.subarray(0, 1024)).includes('%PDF');
  if (isPdf && !pages) return bytes;
  // Loaded when something is sent: the preview must not wait for the PDF library.
  const { assemblePdf, imagesToPdf } = await import('@/lib/convert/pdf-tools');
  if (!isPdf) return imagesToPdf([await photoForPdf(uri)], { title });
  return assemblePdf([bytes], pages!.map((page) => ({ src: 0, index: page - 1 })), title);
}

/** Far print from the phone: the page prints on the printer connected to another phone or browser of this account. */
export function FarPrintRow({ uri, title, copies, pages, disabled, before, offer, children }: Props) {
  const sync = useSync();
  const [sent, setSent] = useState<{ job: PrintJob; to: string } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  if (!sync.user) return <View style={styles.row}>{children}</View>;
  const allowed = planAllows(sync.user.plan, 'print_anywhere');

  function follow(job: PrintJob, to: string) {
    setSent({ job, to });
    stop.current?.();
    stop.current = watchJob(syncController(), job.id, (next) => {
      setSent({ job: next, to });
      if (next.status === 'done') toast({ message: `${title} printed on ${to}`, tone: 'success' });
    });
  }

  async function send() {
    if (!allowed) return router.push('/plus' as Href);
    if (!uri) return;
    const controller = syncController();
    const found = await attempt(() => withLoading('Finding your printers…', () => controller.devices()));
    if (!found.ok) return showError('Could not read your devices', found.error, 'Check the internet and try again.');
    const targets = printTargets(found.value, controller.deviceId());
    if (!targets.length) return toast({ message: 'No other device yet. Sign in with this account on another phone or at the Seznik A4 website.' });
    const id = await choose<string>({
      title: 'Where should it print?',
      message: 'Seznik A4 must be open there, with the printer connected.',
      options: targets.slice(0, 12).map((d) => ({ label: deviceName(d), value: d.deviceId, hint: targetLine(d), icon: canPrintNow(d) ? ('print' as const) : ('phone-portrait' as const) })),
    });
    const target = targets.find((d) => d.deviceId === id);
    if (!target || !(await before())) return;
    const r = await attempt(() => withLoading('Sending…', async () => controller.sendPrintJob({ pdf: await pdfOf(uri, pages, title), title, copies, targetDevice: target.deviceId })));
    if (!r.ok) return showError('Could not send it', r.error, 'Check the internet and try again.');
    follow(r.value, deviceName(target));
  }

  async function change(status: 'queued' | 'cancelled') {
    if (!sent) return;
    const r = await attempt(() => syncController().setPrintJobStatus(sent.job.id, status));
    if (r.ok) follow(r.value, sent.to);
    else showError('That did not work', r.error, 'Check the internet and try again.');
  }

  return (
    <>
      {sent ? <SentCard job={sent.job} to={sent.to} onChange={(status) => void change(status)} onClose={() => setSent(null)} /> : null}
      <View style={styles.row}>
        {children}
        {offer && !sent ? (
          <PrimaryButton
            label={allowed ? 'Other device' : 'Other device · Plus'}
            accessibilityLabel="Print on another device"
            icon="phone-portrait"
            variant="secondary"
            compact
            disabled={disabled || !uri}
            onPress={() => void send()}
            style={styles.other}
          />
        ) : null}
      </View>
    </>
  );
}

function SentCard({ job, to, onChange, onClose }: { job: PrintJob; to: string; onChange: (status: 'queued' | 'cancelled') => void; onClose: () => void }) {
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <StoryIcon name="print" size={28} />
      <View style={styles.text}>
        <ThemedText type="smallBold">{words(job, to)}</ThemedText>
        {job.status === 'failed' && job.error ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {job.error}
          </ThemedText>
        ) : null}
      </View>
      {job.status === 'queued' ? <PrimaryButton label="Cancel" compact variant="secondary" onPress={() => onChange('cancelled')} /> : null}
      {job.status === 'failed' ? <PrimaryButton label="Send again" compact variant="secondary" onPress={() => onChange('queued')} /> : null}
      {jobEnded(job) ? <PrimaryButton label="OK" compact variant="secondary" onPress={onClose} /> : null}
    </View>
  );
}

function words(job: PrintJob, to: string): string {
  if (job.status === 'queued') return `Sent to ${to}. It prints when that device takes it.`;
  if (job.status === 'received') return `${to} has it…`;
  if (job.status === 'printing') return `Printing on ${to}…`;
  if (job.status === 'done') return `Printed on ${to}`;
  if (job.status === 'failed') return `${to} could not print it`;
  return 'Cancelled. Nothing was printed.';
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: 8, borderRadius: 18, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    row: { flexDirection: 'row', gap: 8 },
    other: { minHeight: 48, flexShrink: 1 },
    text: { flex: 1, gap: 2 },
  }),
);
