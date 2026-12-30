import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { attempt } from '@/lib/attempt';
import { showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { FormActionBar } from '@/components/form/form-actions';
import { Screen } from '@/components/screen';
import { SHEET_MARGIN_MM, SheetCanvas } from '@/components/sheet-canvas';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import {
  CAPTION_MM,
  COLLAGE_LAYOUTS,
  collageCells,
  collageHtml,
  photoForSlot,
  type CollageGap,
  type CollageLayout,
} from '@/lib/printables/collage';
import { PAGE_H } from '@/lib/printables/id-photos';
import { pickPhotos, toDataUris, type PickedPhoto } from '@/lib/printables/image-data';

const MAX_PHOTOS = 9;

function layoutFor(count: number): CollageLayout {
  if (count <= 2) return '2';
  if (count === 3) return '3';
  if (count === 4) return '4';
  if (count <= 6) return '6';
  return '9';
}

export default function CollageScreen() {
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [layout, setLayout] = useState<CollageLayout>('4');
  const [gap, setGap] = useState<CollageGap>('small');
  const [border, setBorder] = useState(false);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const slots = COLLAGE_LAYOUTS.find((item) => item.value === layout)?.slots ?? 4;
  const cells = collageCells(layout, gap, Boolean(caption.trim()));

  async function addPhotos(camera: boolean) {
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return;
    const done = await attempt(async () => {
      const picked = await pickPhotos({ camera, multiple: !camera, limit: room });
      if (picked.length === 0) return;
      const next = [...photos, ...picked].slice(0, MAX_PHOTOS);
      if (photos.length === 0) setLayout(layoutFor(next.length));
      setPhotos(next);
    });
    if (!done.ok) {
      showError(camera ? 'Could not open the camera' : 'Could not add these photos', done.error, 'Try other photos.');
    }
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, i) => i !== index));
  }

  async function preview() {
    if (photos.length === 0 || busy) return;
    setBusy(true);
    const done = await attempt(async () => {
      // Only embed the photos this layout shows.
      const used = photos.slice(0, slots);
      // One at a time and at most collage-cell size, so the photos never sit in memory at full size together.
      const dataUris = await toDataUris(used, used.length > 2 ? 1200 : 1700);
      openPreview({
        title: 'Photo collage',
        kind: 'image',
        html: collageHtml({ layout, gap, border, caption, dataUris }),
        preset: { content: 'photo' },
      });
    });
    if (!done.ok) {
      showError('Could not prepare the collage', done.error, 'Try other photos.');
    }
    setBusy(false);
  }

  const shown = Math.min(photos.length, slots);
  const footer =
    photos.length > 0 ? (
      <FormActionBar
        summary={
          photos.length > slots
            ? { label: 'This layout fits', value: `${slots} of ${photos.length} photos` }
            : { label: 'On one A4', value: `${shown} ${shown === 1 ? 'photo' : 'photos'}` }
        }
        primary={{ label: 'Preview & print', busy, onPress: () => void preview() }}
      />
    ) : undefined;

  return (
    <Screen title="Photo collage" eyebrow="Photos" subtitle="Put up to 9 photos on one A4 sheet." tabBar={false} backdrop="quiet" footer={footer}>
      {photos.length === 0 ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.pickers}>
          <PickTile icon="images" title="Pick photos" hint="Choose up to 9 from your gallery" onPress={() => void addPhotos(false)} />
          <PickTile icon="camera" title="Take a photo" hint="Add more after" onPress={() => void addPhotos(true)} />
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <View style={styles.previewCard}>
            <ThemedText type="label" themeColor="textSecondary">
              How it will print
            </ThemedText>
            <SheetCanvas>
              {(k) => (
                <>
                  {cells.map((cell, index) => {
                    const photo = photoForSlot(layout, cell.slot, photos.length);
                    return (
                      <View
                        key={`${layout}-${index}`}
                        style={[
                          styles.cell,
                          photo < 0 && styles.cellEmpty,
                          border && photo >= 0 && styles.cellBorder,
                          {
                            left: (SHEET_MARGIN_MM + cell.x) * k,
                            top: (SHEET_MARGIN_MM + cell.y) * k,
                            width: cell.w * k,
                            height: cell.h * k,
                          },
                        ]}>
                        {photo >= 0 ? (
                          <Image source={{ uri: photos[photo].uri }} contentFit="cover" style={StyleSheet.absoluteFill} />
                        ) : (
                          <AnimatedPressable accessibilityLabel="Add photos to this empty space" onPress={() => void addPhotos(false)} style={[StyleSheet.absoluteFill, styles.cellAdd]}>
                            <AppIcon name="add" size={18} color={Colors.light.muted} />
                          </AnimatedPressable>
                        )}
                      </View>
                    );
                  })}
                  {caption.trim() ? (
                    <ThemedText
                      numberOfLines={1}
                      style={[
                        styles.caption,
                        {
                          left: SHEET_MARGIN_MM * k,
                          right: SHEET_MARGIN_MM * k,
                          top: (SHEET_MARGIN_MM + PAGE_H - CAPTION_MM) * k,
                          height: CAPTION_MM * k,
                          lineHeight: CAPTION_MM * k,
                          fontSize: 6.4 * k,
                        },
                      ]}>
                      {caption.trim()}
                    </ThemedText>
                  ) : null}
                </>
              )}
            </SheetCanvas>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
            {photos.map((photo, index) => (
              <View key={`${photo.uri}-${index}`} style={styles.thumb}>
                <Image source={{ uri: photo.uri }} contentFit="cover" style={StyleSheet.absoluteFill} />
                <View style={styles.thumbNumber}>
                  <ThemedText type="caption" style={styles.thumbNumberText}>
                    {index + 1}
                  </ThemedText>
                </View>
                <AnimatedPressable accessibilityLabel={`Remove photo ${index + 1}`} onPress={() => removePhoto(index)} style={styles.remove}>
                  <View style={styles.removeDot}>
                    <AppIcon name="close" size={14} color={Colors.light.white} />
                  </View>
                </AnimatedPressable>
              </View>
            ))}
            {photos.length < MAX_PHOTOS ? (
              <AnimatedPressable accessibilityLabel="Add photos" onPress={() => void addPhotos(false)} style={[styles.thumb, styles.addThumb]}>
                <AppIcon name="add" size={24} color={Colors.light.primaryInk} />
                <ThemedText type="caption" themeColor="primaryDark">
                  Add
                </ThemedText>
              </AnimatedPressable>
            ) : null}
          </ScrollView>

          <View style={controlStyles.card}>
            <SettingGroup title="Layout">
              <Segmented
                columns={2}
                options={COLLAGE_LAYOUTS.map((item) => ({ value: item.value, label: item.label, hint: item.hint }))}
                value={layout}
                onChange={setLayout}
              />
            </SettingGroup>
            <SettingGroup title="Space between photos">
              <Segmented
                options={[
                  { value: 'none' as CollageGap, label: 'None' },
                  { value: 'small' as CollageGap, label: 'Small' },
                  { value: 'large' as CollageGap, label: 'Large' },
                ]}
                value={gap}
                onChange={setGap}
              />
            </SettingGroup>
            <ToggleRow title="Border" hint="A black line around each photo" icon="square-outline" value={border} onChange={setBorder} />
            <SettingGroup title="Caption" note="Printed along the bottom of the page. Leave empty for none.">
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="e.g. Goa trip 2026"
                placeholderTextColor={Colors.light.textSecondary}
                accessibilityLabel="Caption"
                maxLength={60}
                style={controlStyles.input}
              />
            </SettingGroup>
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

function PickTile({ icon, title, hint, onPress }: { icon: AppIconName; title: string; hint: string; onPress: () => void }) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.pick}>
      <View style={styles.pickIcon}>
        <StoryIcon name={icon} size={42} />
      </View>
      <View style={styles.flex}>
        <ThemedText type="subheading">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={20} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  pickers: {
    gap: Spacing.two,
  },
  stack: {
    gap: Spacing.three,
  },
  pick: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  pickIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  previewCard: {
    backgroundColor: Colors.light.paper,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    padding: Spacing.three,
    gap: 14,
    boxShadow: Glass.shadow,
  },
  cell: {
    position: 'absolute',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
  },
  cellAdd: { alignItems: 'center', justifyContent: 'center' },
  cellEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.borderStrong,
    backgroundColor: Colors.light.surface,
  },
  cellBorder: {
    borderWidth: 1,
    borderColor: Colors.light.text,
  },
  caption: {
    position: 'absolute',
    textAlign: 'center',
    fontWeight: '700',
    color: Colors.light.text,
  },
  thumbs: {
    gap: 10,
    paddingVertical: 2,
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.light.background,
  },
  thumbNumber: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  thumbNumberText: {
    color: Colors.light.white,
  },
  remove: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 5,
  },
  removeDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.backgroundElement,
  },
})
);
