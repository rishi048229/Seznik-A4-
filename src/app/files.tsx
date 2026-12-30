import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useDeferredValue, useEffect, useState, useSyncExternalStore } from 'react';
import { BackHandler, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { CloudFolder, FOLDER_OPENING_MS } from '@/components/cloud-folder';
import { FileMark } from '@/components/file-mark';
import { FolderEditor } from '@/components/folder-editor';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { kindOfFile, pickFiles, sizeText, type CloudFile } from '@/lib/cloud-files';
import { filesByFolder, foldersOf } from '@/lib/cloud-folders';
import { openFromCloud, saveToCloud } from '@/lib/cloud-transfer';
import { fileGlyph } from '@/lib/convert/file-glyph';
import { shareFileAny } from '@/lib/convert/phone-files';
import { choose, confirm, prompt, showError, toast, withLoading } from '@/lib/dialog';
import { fileToPreview } from '@/lib/documents/convert';
import { openPreview } from '@/lib/open-preview';
import { planAllows } from '@/lib/plan';
import { cloudFiles } from '@/lib/storage/cloud-files';
import { cloudFolders } from '@/lib/storage/cloud-folders';
import { syncController, useSync } from '@/lib/sync/manager';

const SAMPLES = ['Notice.pdf', 'Letter.docx', 'Accounts.xlsx', 'Photo.jpg'];
/** Kinds the phone can turn into printed pages (lib/documents/convert.ts). */
const PRINTABLE = /\.(pdf|jpe?g|png|webp|gif|heic|txt|docx|xlsx|pptx)$/i;
const day = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const countText = (count: number, bytes = 0) => (count ? `${count} ${count === 1 ? 'file' : 'files'}${bytes ? ` · ${sizeText(bytes)}` : ''}` : 'Empty');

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
  const [folder, setFolder] = useState<string | null>(null);
  /** The folder just tapped, seen opening before its files show, and the one just left, seen closing. */
  const [opening, setOpening] = useState<string | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  /** The folder being made ('new') or changed. */
  const [editing, setEditing] = useState<string | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const folders = foldersOf(useSyncExternalStore(cloudFolders.subscribe, cloudFolders.get, cloudFolders.get));
  const { width: screen } = useWindowDimensions();
  const [words, setWords] = useState('');
  const typed = useDeferredValue(words);
  const [space, setSpace] = useState<{ used: number; quota: number } | null>(null);
  const count = files.length;
  const current = folders.find((f) => f.id === folder);
  const inside = filesByFolder(files, folders, kindOfFile);
  const here = current ? inside[current.id] : files;

  useEffect(() => {
    void cloudFiles.load();
    void cloudFolders.load();
  }, []);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => {
      setFolder(opening);
      setOpening(null);
      setWords('');
    }, FOLDER_OPENING_MS);
    return () => clearTimeout(timer);
  }, [opening]);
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
      setLeft(folder);
      setFolder(null);
      setWords('');
      return true;
    });
    return () => back.remove();
  }, [folder]);

  function leave() {
    setLeft(folder);
    setFolder(null);
    setWords('');
  }

  async function add() {
    const picked = await attempt(() => DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: true }));
    if (!picked.ok) return showError('Could not open the file picker', picked.error, 'Try again.');
    if (picked.value.canceled) return;
    const list = picked.value.assets;
    let saved = 0;
    const into = current?.own ? current.id : undefined;
    for (const [index, asset] of list.entries()) {
      const label = list.length > 1 ? `Adding ${index + 1} of ${list.length}…` : 'Adding your file…';
      const r = await attempt(() => withLoading(label, () => saveToCloud({ uri: asset.uri, name: asset.name, type: asset.mimeType }, into)));
      if (r.ok) saved += 1;
      else showError(`Could not add ${asset.name}`, r.error, 'Check the internet and try again.');
    }
    if (!saved) return;
    toast({ message: `${saved === 1 ? 'File' : `${saved} files`} added`, tone: 'success' });
  }

  async function open(file: CloudFile) {
    const pdf = kindOfFile(file) === 'pdf';
    const what = await choose<'print' | 'share' | 'rename' | 'move' | 'delete'>({
      title: file.name,
      message: `${sizeText(file.size)} · added ${day(file.addedAt)}`,
      options: [
        ...(PRINTABLE.test(file.name) ? [{ label: 'Preview & print', value: 'print' as const, icon: 'print' as const }] : []),
        { label: 'Share or save to phone', value: 'share', icon: 'share-social', hint: pdf ? 'WhatsApp, email, Files' : undefined },
        { label: 'Rename', value: 'rename', icon: 'create' },
        { label: 'Move to folder', value: 'move', icon: 'folder' },
        { label: 'Delete', value: 'delete', icon: 'trash', destructive: true },
      ],
    });
    if (!what) return;
    if (what === 'rename') {
      const name = await prompt({ title: 'Rename file', initialValue: file.name.replace(/\.[a-z0-9]{1,5}$/i, ''), maxLength: 120, confirmLabel: 'Rename' });
      if (name?.trim()) await cloudFiles.rename(file.id, name);
      return;
    }
    if (what === 'move') {
      const kind = kindOfFile(file);
      const now = folders.some((f) => f.own && f.id === file.folder) ? file.folder : kind;
      const targets = folders.filter((f) => (f.own || f.id === kind) && f.id !== now);
      if (!targets.length) return toast({ message: 'Make a folder first with New folder.' });
      const to = await choose<string>({ title: 'Move to folder', message: file.name, options: targets.map((f) => ({ label: f.label, value: f.id, icon: 'folder' as const })) });
      if (!to) return;
      await cloudFiles.move(file.id, to === kind ? undefined : to);
      toast({ message: `Moved to ${folders.find((f) => f.id === to)?.label}`, tone: 'success' });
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

  /** A paper in the open folder: it comes out first, then its choices show. */
  async function look(file: CloudFile) {
    setLifted(file.id);
    await new Promise((done) => setTimeout(done, 260));
    await open(file);
    setLifted(null);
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

  const searching = typed.trim() !== '';
  // Search looks in the open folder, or in every folder.
  const shown = pickFiles(here, typed, 'new');
  const listed = current || searching ? shown : shown.slice(0, 6);
  // Two folders in a row, with room between them for the papers that fan out.
  const folderWidth = Math.floor((Math.min(screen, 640) - 2 * Spacing.three - 22) / 2);
  return (
    <Screen
      title={current?.label ?? 'Cloud files'}
      eyebrow={current ? 'Cloud files' : undefined}
      subtitle={current ? countText(here.length, here.reduce((sum, file) => sum + file.size, 0)) : 'Your folders, on every device you sign in on.'}
      onBack={current ? leave : undefined}
      tabBar={false}
      footer={<PrimaryButton label="Add files" icon="add" onPress={() => void add()} />}>
      {!current && space ? (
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
      {current && !searching ? (
        <View style={styles.head}>
          <CloudFolder key={current.id} folder={current} files={here} width={Math.min(230, screen * 0.56)} open lifted={lifted} onPaper={(file) => void look(file)} />
          <AnimatedPressable accessibilityLabel={`Change the name or colour of ${current.label}`} onPress={() => setEditing(current.id)} style={styles.edit}>
            <AppIcon name="create" size={18} color={Colors.light.text} />
            <ThemedText type="smallBold">Name and colour</ThemedText>
          </AnimatedPressable>
        </View>
      ) : null}
      {!current && !searching ? (
        <View style={styles.grid}>
          {folders.map((f) => (
            <View key={f.id} style={{ width: folderWidth }}>
              <AnimatedPressable accessibilityLabel={`${f.label} folder, ${countText(inside[f.id].length)}`} onPress={() => setOpening(f.id)}>
                <CloudFolder folder={f} files={inside[f.id]} count={inside[f.id].length} width={folderWidth} open={opening === f.id} closing={left === f.id} />
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel={`Change the name or colour of ${f.label}`} hitSlop={8} onPress={() => setEditing(f.id)} style={styles.pencil}>
                <AppIcon name="create" size={16} color="#1B2420" />
              </AnimatedPressable>
            </View>
          ))}
          <AnimatedPressable accessibilityLabel="New folder" onPress={() => setEditing('new')} style={[styles.newFolder, { width: folderWidth, height: folderWidth * 0.78, marginTop: folderWidth * 0.19 }]}>
            <AppIcon name="add" size={28} color={Colors.light.primary} />
            <ThemedText type="smallBold">New folder</ThemedText>
          </AnimatedPressable>
        </View>
      ) : null}
      {!current && !searching && files.length ? <ThemedText type="subheading">Added lately</ThemedText> : null}
      {files.length === 0 && !current ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Add PDF, Word, Excel, PowerPoint, photos and more, up to 16 MB each. Every file goes into its own folder.
        </ThemedText>
      ) : null}
      {current && !searching && here.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {current.own ? 'Nothing here yet. Add files, or open a file and choose Move to folder.' : 'Nothing here yet. Files of this kind come here by themselves.'}
        </ThemedText>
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
      {editing ? (
        <FolderEditor
          key={editing}
          folder={folders.find((f) => f.id === editing)}
          folders={folders}
          files={inside[editing] ?? []}
          onClose={(saved) => {
            setEditing(null);
            if (saved && editing === 'new') toast({ message: 'Folder made. Open it to add files.', tone: 'success' });
          }}
        />
      ) : null}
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
    head: { alignItems: 'center', gap: Spacing.three, paddingBottom: Spacing.two },
    edit: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    pencil: { position: 'absolute', right: 8, bottom: 10, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFDF6', boxShadow: '0 1px 4px rgba(20, 30, 24, 0.25)' },
    newFolder: { alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.light.primary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
    card: { width: '48.4%', padding: 12, gap: 2, borderRadius: 18, borderWidth: 1, borderColor: Glass.border, backgroundColor: Colors.light.surface },
    art: { height: 100, marginBottom: 8, alignItems: 'center', justifyContent: 'center' },
    photo: { width: '100%', height: 100, borderRadius: 10 },
    meta: { marginTop: 'auto' },
  })
);
