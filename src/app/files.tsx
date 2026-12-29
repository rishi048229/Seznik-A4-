import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useDeferredValue, useEffect, useState, useSyncExternalStore } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FileMark } from '@/components/file-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { FOLDERS, folderTotals, kindOfFile, pickFiles, sizeText, type CloudFile, type FileKind } from '@/lib/cloud-files';
import { openFromCloud, saveToCloud } from '@/lib/cloud-transfer';
import { fileGlyph } from '@/lib/convert/file-glyph';
import { shareFileAny } from '@/lib/convert/phone-files';
import { choose, confirm, prompt, showError, toast, withLoading } from '@/lib/dialog';
import { fileToPreview } from '@/lib/documents/convert';
import { openPreview } from '@/lib/open-preview';
import { planAllows } from '@/lib/plan';
import { cloudFiles } from '@/lib/storage/cloud-files';
import { syncController, useSync } from '@/lib/sync/manager';

const SAMPLES = ['Notice.pdf', 'Letter.docx', 'Accounts.xlsx', 'Photo.jpg'];
/** Kinds the phone can turn into printed pages (lib/documents/convert.ts). */
const PRINTABLE = /\.(pdf|jpe?g|png|webp|gif|heic|txt|docx|xlsx|pptx)$/i;
const day = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const countText = (count: number, bytes: number) => (count ? `${count} ${count === 1 ? 'file' : 'files'}${bytes ? ` · ${sizeText(bytes)}` : ''}` : 'Empty');

const Samples = () => (
  <View style={styles.samples}>
    {SAMPLES.map((name) => (
      <FileMark key={name} title={name} size={56} />
    ))}
  </View>
);

/** Cloud files (Plus): the person's own PDFs, documents and photos. The list syncs; a file downloads when it is used. */
export default function CloudFilesScreen() {
  const sync = useSync();
  const allowed = planAllows(sync.user?.plan, 'cloud_sync');
  const files = useSyncExternalStore(cloudFiles.subscribe, cloudFiles.get, cloudFiles.get);
  /** The open folder; null shows all folders. */
  const [folder, setFolder] = useState<FileKind | null>(null);
  const [words, setWords] = useState('');
  const typed = useDeferredValue(words);
  const [space, setSpace] = useState<{ used: number; quota: number } | null>(null);
  const count = files.length;

  useEffect(() => void cloudFiles.load(), []);
  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    // Asked again after each change: the server knows what is really stored.
    const timer = setTimeout(() => {
      void syncController()
        .me()
        .then(({ usage }) => alive && setSpace({ used: usage.bytes, quota: usage.quotaBytes }), () => undefined);
    }, count ? 6500 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [allowed, count]);

  // The phone's back button leaves the folder first, then the page.
  useEffect(() => {
    if (!folder) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setFolder(null);
      setWords('');
      return true;
    });
    return () => back.remove();
  }, [folder]);

  function go(next: FileKind | null) {
    setFolder(next);
    setWords('');
  }

  async function add() {
    const picked = await attempt(() => DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: true }));
    if (!picked.ok) return showError('Could not open the file picker', picked.error, 'Try again.');
    if (picked.value.canceled) return;
    const list = picked.value.assets;
    let saved = 0;
    const into = new Set<FileKind>();
    for (const [index, asset] of list.entries()) {
      const label = list.length > 1 ? `Adding ${index + 1} of ${list.length}…` : 'Adding your file…';
      const r = await attempt(() => withLoading(label, () => saveToCloud({ uri: asset.uri, name: asset.name, type: asset.mimeType })));
      if (r.ok) {
        saved += 1;
        into.add(kindOfFile(r.value));
      } else showError(`Could not add ${asset.name}`, r.error, 'Check the internet and try again.');
    }
    if (!saved) return;
    const where = into.size === 1 ? FOLDERS.find((f) => into.has(f.id)) : undefined;
    toast({ message: `${saved === 1 ? 'File' : `${saved} files`} added${where ? ` to ${where.label}` : ' to your folders'}`, tone: 'success' });
  }

  async function open(file: CloudFile) {
    const pdf = kindOfFile(file) === 'pdf';
    const what = await choose<'print' | 'share' | 'rename' | 'delete'>({
      title: file.name,
      message: `${sizeText(file.size)} · added ${day(file.addedAt)}`,
      options: [
        ...(PRINTABLE.test(file.name) ? [{ label: 'Preview & print', value: 'print' as const, icon: 'print' as const }] : []),
        { label: 'Share or save to phone', value: 'share', icon: 'share-social', hint: pdf ? 'WhatsApp, email, Files' : undefined },
        { label: 'Rename', value: 'rename', icon: 'create' },
        { label: 'Delete', value: 'delete', icon: 'trash', destructive: true },
      ],
    });
    if (!what) return;
    if (what === 'rename') {
      const name = await prompt({ title: 'Rename file', initialValue: file.name.replace(/\.[a-z0-9]{1,5}$/i, ''), maxLength: 120, confirmLabel: 'Rename' });
      if (name?.trim()) await cloudFiles.rename(file.id, name);
      return;
    }
    if (what === 'delete') {
      const yes = await confirm({ title: `Delete ${file.name}?`, message: 'It is removed from your account and all your devices. This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' });
      if (!yes) return;
      await cloudFiles.remove(file.id);
      toast({ message: 'File deleted', tone: 'success' });
      return;
    }
    const r = await attempt(() =>
      withLoading('Opening…', async () => {
        const uri = await openFromCloud(file);
        return { uri, preview: what === 'print' ? await fileToPreview({ uri, name: file.name, mimeType: file.type }) : null };
      }),
    );
    if (!r.ok) return showError('Could not open the file', r.error, 'Check the internet and try again.');
    if (r.value.preview) {
      openPreview(kindOfFile(file) === 'photo' ? { ...r.value.preview, preset: { content: 'photo' } } : r.value.preview);
      return;
    }
    const shared = await attempt(() => shareFileAny(r.value.uri, file.type || 'application/octet-stream', file.name));
    if (!shared.ok) showError('Could not share the file', shared.error, 'Try again.');
  }

  if (!allowed) {
    return (
      <Screen title="Cloud files" eyebrow="Seznik Plus" tabBar={false}>
        <View style={styles.empty}>
          <Samples />
          <ThemedText type="subheading" style={styles.center}>
            Cloud files come with Plus
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Keep PDFs, Word, Excel and photos in your account and print them from any phone or computer. On the Free plan your work stays on this phone.
          </ThemedText>
          <PrimaryButton label="See Plus" icon="star" onPress={() => router.push('/plus' as Href)} />
        </View>
      </Screen>
    );
  }

  const current = FOLDERS.find((f) => f.id === folder);
  const totals = folderTotals(files);
  const searching = typed.trim() !== '';
  // Search looks in the open folder, or in every folder.
  const shown = pickFiles(files, folder ?? 'all', typed, 'new');
  const listed = folder || searching ? shown : shown.slice(0, 6);
  return (
    <Screen
      title={current?.label ?? 'Cloud files'}
      eyebrow={current ? 'Cloud files' : undefined}
      subtitle={current ? countText(totals[current.id].count, totals[current.id].bytes) : 'Your folders, on every device you sign in on.'}
      onBack={current ? () => go(null) : undefined}
      tabBar={false}
      footer={<PrimaryButton label="Add files" icon="add" onPress={() => void add()} />}>
      {!folder && space ? (
        <View style={styles.space}>
          <ThemedText type="caption" themeColor="textSecondary">
            {sizeText(space.used)} of {sizeText(space.quota)} used
          </ThemedText>
          <View style={styles.meter}>
            <View style={[styles.fill, { width: `${Math.max(Math.min(1, space.used / (space.quota || 1)) * 100, space.used ? 2 : 0)}%` }]} />
          </View>
        </View>
      ) : null}
      {files.length ? (
        <View style={styles.search}>
          <AppIcon name="search" size={20} color={Colors.light.textSecondary} />
          <TextInput value={words} onChangeText={setWords} placeholder={current ? `Search in ${current.label}` : 'Search all folders'} placeholderTextColor={Colors.light.textSecondary} accessibilityLabel="Search your files" style={styles.input} />
        </View>
      ) : null}
      {!folder && !searching ? (
        <View style={styles.grid}>
          {FOLDERS.map((f) => (
            <AnimatedPressable key={f.id} accessibilityRole="button" accessibilityLabel={`${f.label} folder, ${countText(totals[f.id].count, 0)}`} onPress={() => go(f.id)} style={styles.folder}>
              <StoryIcon story={`folder-${f.tag}`} size={60} align="start" />
              <ThemedText type="smallBold" numberOfLines={1} style={styles.folderName}>
                {f.label}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {countText(totals[f.id].count, totals[f.id].bytes)}
              </ThemedText>
            </AnimatedPressable>
          ))}
        </View>
      ) : null}
      {!folder && !searching && files.length ? <ThemedText type="subheading">Added lately</ThemedText> : null}
      {files.length === 0 && !folder ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Add PDF, Word, Excel, PowerPoint, photos and more, up to 16 MB each. Every file goes into its own folder.
        </ThemedText>
      ) : null}
      {folder && current && totals[folder].count === 0 ? (
        <View style={styles.empty}>
          <StoryIcon story={`folder-${current.tag}`} size={88} />
          <ThemedText type="subheading" style={styles.center}>
            Nothing here yet
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            {folder === 'other' ? 'Text, ZIP and other files you add are kept here.' : `${current.label === 'Photos' ? 'Photos' : `${current.label} files`} you add are kept here.`}
          </ThemedText>
        </View>
      ) : searching && listed.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          No file called “{typed}”.
        </ThemedText>
      ) : (
        <View style={styles.grid}>
          {listed.map((file) => (
            <AnimatedPressable key={file.id} accessibilityRole="button" accessibilityLabel={`${file.name}, ${sizeText(file.size)}`} onPress={() => void open(file)} style={styles.card}>
              <View style={styles.art}>
                {file.thumb && fileGlyph(file.name, file.type) === 'fileJpg' ? (
                  <Image source={{ uri: `data:image/jpeg;base64,${file.thumb}` }} style={styles.photo} contentFit="cover" />
                ) : (
                  <FileMark title={file.name} mimeType={file.type} size={72} />
                )}
              </View>
              <ThemedText type="smallBold" numberOfLines={2}>
                {file.name}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.meta}>
                {sizeText(file.size)} · {day(file.addedAt)}
              </ThemedText>
            </AnimatedPressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    samples: { flexDirection: 'row', gap: 12, marginBottom: Spacing.two },
    empty: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five, paddingHorizontal: Spacing.three, borderRadius: 24, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Glass.border },
    center: { textAlign: 'center' },
    space: { gap: 6 },
    meter: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: Glass.border },
    fill: { height: 6, borderRadius: 3, backgroundColor: Colors.light.primarySolid },
    search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    input: { flex: 1, fontFamily: BrandFonts.medium, fontSize: 15, color: Colors.light.text, paddingVertical: 10 },
    folder: { width: '48.4%', padding: 14, borderRadius: 20, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface, boxShadow: Glass.shadow },
    folderName: { marginTop: 10 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
    card: { width: '48.4%', padding: 12, gap: 2, borderRadius: 18, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    art: { height: 100, marginBottom: 8, alignItems: 'center', justifyContent: 'center' },
    photo: { width: '100%', height: 100, borderRadius: 10 },
    meta: { marginTop: 'auto' },
  })
);
