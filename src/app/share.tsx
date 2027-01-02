import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { shareBridge, type SharedFile } from 'thermal-printer';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { FileMark } from '@/components/file-mark';
import { PageOutline } from '@/components/page-outline';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { fileToPreview } from '@/lib/documents/convert';
import { pickDocument } from '@/lib/documents/pick';
import { handOff } from '@/lib/hand-off';
import { openPreview } from '@/lib/open-preview';
import { toDataUri } from '@/lib/printables/image-data';
import { clearInbox, getInbox, pullShared, subscribeInbox } from '@/lib/share-inbox';

type PerPage = '1' | '2' | '4';

function isImage(file: SharedFile) {
  return file.mimeType.startsWith('image/');
}

function isPdf(file: SharedFile) {
  return file.mimeType.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');
}

function sizeLabel(bytes: number) {
  if (!bytes) return '';
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function fromWhatsApp(source: string | null) {
  return Boolean(source && source.includes('whatsapp'));
}

/** The most photos one shared print job embeds (more would make a very large print document). */
const MAX_PHOTOS = 40;

/** Several photos on A4 pages: 1, 2 or 4 to a page, each fitted without cropping. */
async function photosHtml(files: SharedFile[], perPage: PerPage) {
  const per = Number(perPage);
  // One at a time and scaled to the cell (1 per page ≈ full A4, 4 per page ≈ a quarter), so many
  // shared photos never sit in memory at full size together.
  const maxPx = per === 1 ? 1700 : per === 2 ? 1400 : 1000;
  const cells: string[] = [];
  for (const file of files.slice(0, MAX_PHOTOS)) {
    cells.push(`<div class="cell"><img src="${await toDataUri(file.uri, file.mimeType, maxPx)}" alt="" /></div>`);
  }
  const pages: string[] = [];
  for (let i = 0; i < cells.length; i += per) pages.push(`<div class="page p${per}">${cells.slice(i, i + per).join('')}</div>`);
  return wrapPrintHtml(
    pages.join(''),
    `@page { size: A4; margin: 8mm; }
     body { padding: 0; }
     .page { height: 280mm; display: grid; gap: 4mm; page-break-after: always; }
     .page:last-child { page-break-after: auto; }
     .p1 { grid-template: 1fr / 1fr; }
     .p2 { grid-template: 1fr 1fr / 1fr; }
     .p4 { grid-template: 1fr 1fr / 1fr 1fr; }
     .cell { display: flex; align-items: center; justify-content: center; overflow: hidden; min-height: 0; }
     .cell img { max-width: 100%; max-height: 100%; object-fit: contain; }`
  );
}

export default function ShareScreen() {
  const payload = useSyncExternalStore(subscribeInbox, getInbox, getInbox);
  const [checking, setChecking] = useState(!payload);
  const [perPage, setPerPage] = useState<PerPage>('1');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void pullShared().finally(() => setChecking(false));
  }, []);

  const files = payload?.files ?? [];
  const images = files.filter(isImage);
  const others = files.filter((file) => !isImage(file));
  /** How many of the photos one job really prints. */
  const photoCount = Math.min(images.length, MAX_PHOTOS);

  async function run(key: string, task: () => Promise<void>) {
    if (busy) return;
    setBusy(key);
    try {
      await task();
    } catch (error) {
      showError('Could not open it', error, 'Try again.');
    }
    setBusy(null);
  }

  function printFile(file: SharedFile) {
    void run(file.uri, async () => {
      const preview = await fileToPreview({ uri: file.uri, name: file.name, mimeType: file.mimeType });
      openPreview(isImage(file) ? { ...preview, preset: { content: 'photo' } } : preview);
    });
  }

  function printPhotos() {
    if (images.length === 1) {
      printFile(images[0]);
      return;
    }
    void run('photos', async () => {
      openPreview({
        title: `${photoCount} photos`,
        kind: 'image',
        pageCount: Math.ceil(photoCount / Number(perPage)),
        html: await photosHtml(images, perPage),
        preset: { content: 'photo' },
      });
    });
  }

  function printText() {
    if (!payload?.text) return;
    openPreview({
      title: payload.subject || 'Message',
      kind: 'document',
      html: wrapPrintHtml(
        `${payload.subject ? `<h2>${escapeHtml(payload.subject)}</h2>` : ''}<pre style="font-family:inherit;font-size:13pt;">${escapeHtml(payload.text)}</pre>`
      ),
      preset: { content: 'text' },
    });
  }

  function readText(file: SharedFile) {
    router.push(`/extract?uri=${handOff(file.uri)}&name=${encodeURIComponent(file.name)}&kind=${isPdf(file) ? 'pdf' : 'image'}` as Href);
  }

  const footer =
    images.length > 0 ? (
      <PrimaryButton
        label={busy === 'photos' ? 'Preparing…' : images.length === 1 ? 'Print photo' : `Print ${photoCount} photos`}
        icon="print"
        disabled={Boolean(busy)}
        onPress={printPhotos}
      />
    ) : others.length === 1 ? (
      <PrimaryButton label={busy ? 'Opening…' : 'Print'} icon="print" disabled={Boolean(busy)} onPress={() => printFile(others[0])} />
    ) : null;

  return (
    <Screen
      title={payload ? 'Ready to print' : 'Print from WhatsApp'}
      eyebrow={payload ? (fromWhatsApp(payload.source) ? 'From WhatsApp' : 'Shared with Seznik A4') : 'Share to print'}
      tabBar={false}
      backdrop="quiet"
      footer={footer}>
      {checking && !payload ? <PageOutline path="/share" /> : null}

      {!payload && !checking ? <HowTo /> : null}

      {payload ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          {images.length > 0 ? (
            <View style={controlStyles.card}>
              <View style={styles.thumbs}>
                {images.slice(0, 8).map((file) => (
                  <Image key={file.uri} source={{ uri: file.uri }} style={styles.thumb} contentFit="cover" />
                ))}
                {images.length > 8 ? (
                  <View style={[styles.thumb, styles.more]}>
                    <ThemedText type="smallBold">+{images.length - 8}</ThemedText>
                  </View>
                ) : null}
              </View>
              {images.length > MAX_PHOTOS ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  You shared {images.length} photos. One print takes the first {MAX_PHOTOS}; share the rest again after it.
                </ThemedText>
              ) : null}
              {images.length > 1 ? (
                <SettingGroup title="Photos on each page">
                  <Segmented
                    options={[
                      { value: '1', label: '1', hint: 'Full page' },
                      { value: '2', label: '2', hint: 'Half page' },
                      { value: '4', label: '4', hint: 'Quarter' },
                    ]}
                    value={perPage}
                    onChange={setPerPage}
                  />
                </SettingGroup>
              ) : (
                <View style={styles.actions}>
                  <SmallAction icon="person" label="Passport photo" onPress={() => router.push(`/id-photos?uri=${handOff(images[0].uri)}` as Href)} />
                  <SmallAction icon="text" label="Read text" onPress={() => readText(images[0])} />
                  <SmallAction
                    icon="contrast"
                    label="Sharp B&W"
                    onPress={() =>
                      openPreview({ title: images[0].name, kind: 'image', uri: images[0].uri, mimeType: images[0].mimeType, preset: { content: 'text', contrast: 3 } })
                    }
                  />
                </View>
              )}
            </View>
          ) : null}

          {others.map((file) => (
            <View key={file.uri} style={controlStyles.card}>
              <View style={styles.fileRow}>
                <FileMark mimeType={file.mimeType} title={file.name} />
                <View style={styles.flex}>
                  <ThemedText type="smallBold" numberOfLines={2}>
                    {file.name}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {[isPdf(file) ? 'PDF' : file.mimeType.split('/').pop()?.toUpperCase(), sizeLabel(file.size)].filter(Boolean).join(' · ')}
                  </ThemedText>
                </View>
              </View>
              <View style={styles.actions}>
                <SmallAction icon="print" label={busy === file.uri ? 'Opening…' : 'Print'} onPress={() => printFile(file)} />
                {isPdf(file) ? <SmallAction icon="text" label="Read text" onPress={() => readText(file)} /> : null}
              </View>
            </View>
          ))}

          {payload.text ? (
            <View style={controlStyles.card}>
              <ThemedText type="smallBold">Message</ThemedText>
              <ThemedText type="small" numberOfLines={8}>
                {payload.text}
              </ThemedText>
              <PrimaryButton label="Print this message" icon="print" variant="secondary" onPress={printText} />
            </View>
          ) : null}

          {files.length === 0 && !payload.text ? (
            <ThemedText type="small" themeColor="textSecondary">
              Nothing printable came through. Try sharing the file again.
            </ThemedText>
          ) : null}

          <PrimaryButton label="Done" icon="checkmark" variant="ghost" onPress={() => { clearInbox(); if (router.canGoBack()) router.back(); else router.replace('/'); }} />
        </Animated.View>
      ) : null}
    </Screen>
  );
}

function HowTo() {
  const whatsapp = shareBridge.isWhatsAppInstalled();
  const steps: { icon: AppIconName; title: string; hint: string }[] = [
    { icon: 'chatbubbles', title: 'Open the chat', hint: 'In WhatsApp, find the photo, PDF or document' },
    { icon: 'share-social', title: 'Tap Share', hint: 'Long-press it, then the share arrow (or ⋮ → Share)' },
    { icon: 'print', title: 'Pick Seznik A4', hint: 'It opens here, ready to print' },
  ];
  return (
    <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <StoryIcon name="logo-whatsapp" size={96} />
        </View>
        <ThemedText type="heading" style={styles.center}>
          Print anything from WhatsApp
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Photos, PDFs, Word and Excel files, even messages. No downloads, no laptop.
        </ThemedText>
      </View>
      <View style={controlStyles.card}>
        {steps.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.stepNumber}>
              <ThemedText type="smallBold" style={styles.onInk}>
                {index + 1}
              </ThemedText>
            </View>
            <View style={styles.flex}>
              <ThemedText type="smallBold">{step.title}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {step.hint}
              </ThemedText>
            </View>
            <AppIcon name={step.icon} size={22} color={Colors.light.text} />
          </View>
        ))}
      </View>
      {whatsapp ? (
        <PrimaryButton label="Open WhatsApp" icon="logo-whatsapp" onPress={() => {
                if (!shareBridge.openWhatsApp()) Alert.alert('Could not open WhatsApp', 'Check that WhatsApp is installed on this phone.');
              }} />
      ) : null}
      <PrimaryButton
        label="Pick a file instead"
        icon="folder-open"
        variant="secondary"
        onPress={() =>
          void pickDocument()
            .then((preview) => {
              if (preview) openPreview(preview);
            })
            .catch((error: unknown) => showError('Could not open it', error, 'Try again.'))
        }
      />
      <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
        Works the same from Gmail, Files, Drive and any app with a Share button. On a PDF in WhatsApp you can also tap ⋮ → Open with → Seznik A4.
      </ThemedText>
    </Animated.View>
  );
}

function SmallAction({ icon, label, onPress }: { icon: AppIconName; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.smallAction}>
      <AppIcon name={icon} size={20} color={Colors.light.text} />
      <ThemedText type="caption" style={styles.center} numberOfLines={1}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.three,
  },
  heroIcon: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.light.primarySolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onInk: {
    color: Colors.light.onPrimary,
  },
  flex: {
    flex: 1,
  },
  thumbs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  thumb: {
    width: 72,
    height: 96,
    borderRadius: 10,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  smallAction: {
    flex: 1,
    minHeight: 64,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
})
);
