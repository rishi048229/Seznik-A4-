import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { CloudFolder } from '@/components/cloud-folder';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import type { CloudFile } from '@/lib/cloud-files';
import { FOLDER_COLORS, FOLDER_COLOR_NAMES, folderNameProblem, MAX_FOLDER_NAME, type Folder, type FolderColor } from '@/lib/cloud-folders';
import { confirm, showError, toast } from '@/lib/dialog';
import { cloudFolders } from '@/lib/storage/cloud-folders';

/** Makes a folder (no `folder`) or changes the name and colour of one, with a look at the result. */
export function FolderEditor({ folder, folders, files, onClose }: { folder?: Folder; folders: Folder[]; files: CloudFile[]; onClose: (saved?: string) => void }) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(folder?.label ?? '');
  const [color, setColor] = useState<FolderColor>(folder?.color ?? 'green');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const problem = folderNameProblem(name, folders, folder?.id);
  const shown = tried || name ? problem : null;

  async function save() {
    setTried(true);
    if (problem || busy) return;
    setBusy(true);
    const r = await attempt(() => cloudFolders.save({ id: folder?.id, name, color }));
    if (r.ok) return onClose(r.value);
    setBusy(false);
    showError('Could not save the folder', r.error, 'Try again.');
  }
  async function remove() {
    if (!folder) return;
    onClose();
    const yes = await confirm({ title: `Delete the folder ${folder.label}?`, message: 'Its files are kept. They go back to the folder of their kind, like Photos or PDF.', confirmLabel: 'Delete folder', tone: 'danger' });
    if (!yes) return;
    await cloudFolders.remove(folder.id);
    toast({ message: 'Folder deleted. Its files are kept.', tone: 'success' });
  }

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={() => onClose()}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable accessibilityLabel="Close" onPress={() => onClose()} style={styles.scrim} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body} bounces={false}>
            <View style={styles.look}>
              <CloudFolder folder={{ label: name.trim() || 'New folder', color, note: folder?.note }} files={files} count={files.length} width={150} open />
            </View>
            <ThemedText type="subheading">{folder ? 'Name and colour' : 'New folder'}</ThemedText>
            <View>
              <TextInput value={name} onChangeText={setName} maxLength={MAX_FOLDER_NAME} autoFocus={!folder} placeholder="Court papers, Class 7, Bills…" placeholderTextColor={Colors.light.textSecondary} accessibilityLabel="Folder name" style={[styles.input, shown ? styles.bad : null]} returnKeyType="done" onSubmitEditing={() => void save()} />
              {shown ? (
                <ThemedText type="caption" themeColor="danger">
                  {shown}
                </ThemedText>
              ) : null}
            </View>
            <View style={styles.colors} accessibilityRole="radiogroup">
              {FOLDER_COLOR_NAMES.map((c) => (
                <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: c === color }} accessibilityLabel={FOLDER_COLORS[c].label} onPress={() => setColor(c)} style={[styles.ring, c === color && styles.ringOn]}>
                  <View style={[styles.dot, { backgroundColor: FOLDER_COLORS[c].front[1] }]}>{c === color ? <AppIcon name="checkmark" size={20} color="#14201A" /> : null}</View>
                </Pressable>
              ))}
            </View>
            <PrimaryButton label={folder ? 'Save' : 'Create folder'} icon="checkmark" disabled={busy} onPress={() => void save()} />
            {folder?.own ? <PrimaryButton label="Delete folder" icon="trash" variant="secondary" onPress={() => void remove()} /> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(14,21,18,0.45)' },
    sheet: { maxHeight: '92%', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: Colors.light.surface },
    body: { padding: Spacing.three, gap: Spacing.three },
    look: { alignItems: 'center' },
    input: { minHeight: 52, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: Glass.border, fontFamily: BrandFonts.medium, fontSize: 16, color: Colors.light.text },
    bad: { borderColor: Colors.light.danger },
    colors: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
    ring: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
    ringOn: { borderColor: Colors.light.primarySolid },
    dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  })
);
