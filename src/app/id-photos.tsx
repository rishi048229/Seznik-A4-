import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { attempt } from '@/lib/attempt';
import { showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SHEET_MARGIN_MM, SheetCanvas } from '@/components/sheet-canvas';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { handedOver } from '@/lib/hand-off';
import { openPreview } from '@/lib/open-preview';
import {
  clampCrop,
  coverFactors,
  cropBox,
  DEFAULT_CROP,
  ID_CARD,
  idCardHtml,
  idCardPlacements,
  MAX_ZOOM,
  PHOTO_PRESETS,
  photoGrid,
  photoPlacements,
  passportHtml,
  type Crop,
  type PhotoPresetKey,
} from '@/lib/printables/id-photos';
import { measurePhoto, pickPhotos, toDataUri, type PickedPhoto } from '@/lib/printables/image-data';
import { canRemoveBackground, getVision } from '@/lib/vision-shim';

type Mode = 'passport' | 'idcard';
type CountKey = 'fill' | '4' | '6' | '8' | '12';
type Photo = PickedPhoto & { aspect: number };
type Side = { photo: PickedPhoto; rotation: number };

export default function IdPhotosScreen() {
  const [mode, setMode] = useState<Mode>('passport');
  const [busy, setBusy] = useState(false);

  // Passport photo
  const [photo, setPhoto] = useState<Photo | null>(null);
  const params = useLocalSearchParams<{ uri?: string }>();

  // A photo handed over from another screen (e.g. shared from WhatsApp).
  useEffect(() => {
    const uri = handedOver(params.uri);
    if (!uri) return;
    const name = uri.split('/').pop() ?? 'Photo';
    const mimeType = /\.png$/i.test(name) ? 'image/png' : 'image/jpeg';
    void measurePhoto(uri, { width: 0, height: 0 }).then((size) => {
      if (size.width > 0 && size.height > 0) setPhoto({ uri, name, mimeType, width: size.width, height: size.height, aspect: size.width / size.height });
    });
  }, [params.uri]);
  const [presetKey, setPresetKey] = useState<PhotoPresetKey>('passport');
  const [customW, setCustomW] = useState(35);
  const [customH, setCustomH] = useState(45);
  const [count, setCount] = useState<CountKey>('fill');
  const [cutLines, setCutLines] = useState(true);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);
  const [cropVersion, setCropVersion] = useState(0);
  const [whiteBg, setWhiteBg] = useState(false);
  const [cleaned, setCleaned] = useState<{ source: string; uri: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const visionReady = canRemoveBackground();

  // ID card copy
  const [front, setFront] = useState<Side | null>(null);
  const [back, setBack] = useState<Side | null>(null);
  const [twoSets, setTwoSets] = useState(false);
  const [guides, setGuides] = useState(true);

  const preset = PHOTO_PRESETS.find((item) => item.key === presetKey) ?? PHOTO_PRESETS[0];
  const w = presetKey === 'custom' ? customW : preset.w;
  const h = presetKey === 'custom' ? customH : preset.h;
  const grid = photoGrid(w, h);
  const placements = photoPlacements(w, h, count === 'fill' ? 'fill' : Number(count));
  const displayUri = photo ? (whiteBg && cleaned?.source === photo.uri ? cleaned.uri : photo.uri) : null;
  const sides = [front, back].filter((side): side is Side => side != null);

  function resetCrop() {
    setCrop(DEFAULT_CROP);
    setCropVersion((version) => version + 1);
  }

  async function pickPassport(camera: boolean) {
    const done = await attempt(async () => {
      const [picked] = await pickPhotos({ camera });
      if (!picked) return;
      const size = await measurePhoto(picked.uri, picked);
      setPhoto({ ...picked, aspect: size.width / size.height });
      setWhiteBg(false);
      resetCrop();
    });
    if (!done.ok) {
      showError(camera ? 'Could not open the camera' : 'Could not open this photo', done.error, 'Try another photo.');
    }
  }

  async function toggleWhite(next: boolean) {
    if (!next || !photo) {
      setWhiteBg(false);
      return;
    }
    if (cleaned?.source === photo.uri) {
      setWhiteBg(true);
      return;
    }
    const vision = getVision();
    if (!vision) return;
    setRemoving(true);
    const done = await attempt(async () => {
      const result = await vision.removeBackground(photo.uri, { background: '#FFFFFF' });
      setCleaned({ source: photo.uri, uri: result.uri });
      setWhiteBg(true);
    });
    if (!done.ok) {
      showError('Could not clean the background', done.error, 'Try a photo with a plainer background.');
    }
    setRemoving(false);
  }

  async function pickSide(which: 'front' | 'back', camera: boolean) {
    const done = await attempt(async () => {
      const [picked] = await pickPhotos({ camera });
      if (!picked) return;
      const next = { photo: picked, rotation: 0 };
      if (which === 'front') setFront(next);
      else setBack(next);
    });
    if (!done.ok) {
      showError(camera ? 'Could not open the camera' : 'Could not open this photo', done.error, 'Try another photo.');
    }
  }

  function turnSide(which: 'front' | 'back') {
    const turn = (side: Side | null) => (side ? { ...side, rotation: (side.rotation + 90) % 360 } : side);
    if (which === 'front') setFront(turn);
    else setBack(turn);
  }

  async function previewPassport() {
    if (!photo || !displayUri || busy) return;
    setBusy(true);
    const done = await attempt(async () => {
      // A passport photo is a few cm wide: 1200 px leaves room for the crop and is still sharp at 200 dpi.
      const dataUri = await toDataUri(displayUri, displayUri === photo.uri ? photo.mimeType : undefined, 1200);
      openPreview({
        title: `${presetKey === 'custom' ? `${w} × ${h} mm` : preset.label} photos`,
        kind: 'image',
        official: 'id',
        html: passportHtml({
          dataUri,
          w,
          h,
          crop,
          imageAspect: photo.aspect,
          count: count === 'fill' ? 'fill' : Number(count),
          cutLines,
        }),
        preset: { content: 'photo' },
      });
    });
    if (!done.ok) {
      showError('Could not prepare the photos', done.error, 'Try another photo.');
    }
    setBusy(false);
  }

  async function previewIdCard() {
    if (sides.length === 0 || busy) return;
    setBusy(true);
    const done = await attempt(async () => {
      // One side at a time, at ID-card size (86 mm ≈ 700 px at 200 dpi), so full-size photos never pile up in memory.
      const data: { dataUri: string; rotation: (typeof sides)[number]['rotation'] }[] = [];
      for (const side of sides) data.push({ dataUri: await toDataUri(side.photo.uri, side.photo.mimeType, 1200), rotation: side.rotation });
      openPreview({
        title: 'ID card copy',
        kind: 'image',
        official: 'id',
        html: idCardHtml({ sides: data, sets: twoSets ? 2 : 1, guides }),
        preset: { content: 'photo' },
      });
    });
    if (!done.ok) {
      showError('Could not prepare the card', done.error, 'Try another photo.');
    }
    setBusy(false);
  }

  const footer =
    mode === 'passport' && photo ? (
      <>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
          {placements.total} photos · {w} × {h} mm each · one A4
        </ThemedText>
        <PrimaryButton
          label={busy ? 'Preparing…' : 'Preview & print'}
          icon="print"
          live={busy}
          disabled={busy || removing}
          onPress={() => void previewPassport()}
        />
      </>
    ) : mode === 'idcard' && sides.length > 0 ? (
      <>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
          {sides.length * (twoSets ? 2 : 1)} card images at true size (85.6 × 54 mm) · one A4
        </ThemedText>
        <PrimaryButton
          label={busy ? 'Preparing…' : 'Preview & print'}
          icon="print"
          live={busy}
          disabled={busy}
          onPress={() => void previewIdCard()}
        />
      </>
    ) : undefined;

  return (
    <Screen
      title="ID & passport photos"
      eyebrow="Photos"
      subtitle="Print passport photos at the exact size, or copy an ID card front and back."
      tabBar={false}
      backdrop="quiet"
      footer={footer}>
      <Segmented
        options={[
          { value: 'passport', label: 'Passport photo', hint: 'Many on one page', icon: 'person' },
          { value: 'idcard', label: 'ID card copy', hint: 'Front and back', icon: 'card' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'passport' ? (
        !photo || !displayUri ? (
          <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.pickers}>
            <PickTile icon="image" title="Pick a photo" hint="A clear, front-facing photo" onPress={() => void pickPassport(false)} />
            <PickTile icon="camera" title="Take a photo" hint="Stand against a plain wall" onPress={() => void pickPassport(true)} />
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
            <View style={controlStyles.card}>
              <View>
                <ThemedText type="smallBold">Line the face up with the oval</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Drag to move · pinch to zoom
                </ThemedText>
              </View>
              <CropFrame
                key={`${displayUri}-${w}x${h}-${cropVersion}`}
                uri={displayUri}
                imageAspect={photo.aspect}
                frameAspect={w / h}
                initial={crop}
                onCommit={setCrop}
              />
              <View style={styles.row}>
                <SmallButton icon="refresh" label="Reset" onPress={resetCrop} />
                <SmallButton icon="images" label={removing ? 'Please wait…' : 'Change photo'} onPress={() => (removing ? undefined : void pickPassport(false))} />
              </View>
              {visionReady ? (
                <View>
                  <ToggleRow
                    title="White background"
                    hint={removing ? 'Cleaning up the background…' : 'Removes what is behind you'}
                    icon="color-wand"
                    value={whiteBg}
                    onChange={(next) => void toggleWhite(next)}
                  />
                  {removing ? <ActivityIndicator size="small" color={Colors.light.primaryInk} /> : null}
                </View>
              ) : null}
            </View>

            <View style={controlStyles.card}>
              <SettingGroup title="Photo size">
                <Segmented
                  columns={2}
                  options={PHOTO_PRESETS.map((item) => ({ value: item.key, label: item.label, hint: item.hint }))}
                  value={presetKey}
                  onChange={setPresetKey}
                />
              </SettingGroup>
              {presetKey === 'custom' ? (
                <>
                  <SizeRow label="Width" value={customW} min={15} max={100} onChange={setCustomW} />
                  <SizeRow label="Height" value={customH} min={15} max={120} onChange={setCustomH} />
                </>
              ) : null}
              <SettingGroup title="How many" note={`Up to ${grid.max} fit on one A4 at this size.`}>
                <Segmented
                  columns={3}
                  options={[
                    { value: 'fill' as CountKey, label: 'Fill page', hint: `${grid.max} photos` },
                    ...(['4', '6', '8', '12'] as const).map((value) => ({
                      value: value as CountKey,
                      label: value,
                      hint: Number(value) > grid.max ? `Only ${grid.max} fit` : 'photos',
                    })),
                  ]}
                  value={count}
                  onChange={setCount}
                />
              </SettingGroup>
              <ToggleRow title="Cut lines" hint="A thin line around each photo" icon="cut" value={cutLines} onChange={setCutLines} />
            </View>

            <View style={styles.previewCard}>
              <ThemedText type="label" themeColor="textSecondary">
                How it will print
              </ThemedText>
              <SheetCanvas>
                {(k) => {
                  const { cw, ch } = coverFactors(photo.aspect, w / h);
                  const box = cropBox(clampCrop(crop, cw, ch), cw, ch);
                  return placements.items.map((item, index) => (
                    <View
                      key={index}
                      style={[
                        styles.tile,
                        cutLines && styles.tileCut,
                        {
                          left: (SHEET_MARGIN_MM + item.x) * k,
                          top: (SHEET_MARGIN_MM + item.y) * k,
                          width: w * k,
                          height: h * k,
                        },
                      ]}>
                      <Image
                        source={{ uri: displayUri }}
                        contentFit="fill"
                        style={{
                          position: 'absolute',
                          left: box.left * w * k,
                          top: box.top * h * k,
                          width: box.width * w * k,
                          height: box.height * h * k,
                        }}
                      />
                    </View>
                  ));
                }}
              </SheetCanvas>
            </View>
          </Animated.View>
        )
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <SideCard
            title="Front"
            side={front}
            onPick={(camera) => void pickSide('front', camera)}
            onTurn={() => turnSide('front')}
            onRemove={() => setFront(null)}
          />
          <SideCard
            title="Back"
            side={back}
            onPick={(camera) => void pickSide('back', camera)}
            onTurn={() => turnSide('back')}
            onRemove={() => setBack(null)}
          />
          <View style={controlStyles.card}>
            <ToggleRow title="Print 2 sets" hint="Two copies of each side on the page" icon="copy" value={twoSets} onChange={setTwoSets} />
            <ToggleRow title="Cut guides" hint="Dashed card outline to cut along" icon="cut" value={guides} onChange={setGuides} />
          </View>
          {sides.length > 0 ? (
            <View style={styles.previewCard}>
              <ThemedText type="label" themeColor="textSecondary">
                How it will print
              </ThemedText>
              <SheetCanvas>
                {(k) =>
                  idCardPlacements(sides.length, twoSets ? 2 : 1).items.map((item, index) => (
                    <View
                      key={index}
                      style={[
                        styles.card,
                        guides && styles.cardGuide,
                        {
                          left: (SHEET_MARGIN_MM + item.x) * k,
                          top: (SHEET_MARGIN_MM + item.y) * k,
                          width: ID_CARD.w * k,
                          height: ID_CARD.h * k,
                        },
                      ]}>
                      <TurnedPhoto uri={sides[item.side].photo.uri} rotation={sides[item.side].rotation} width={ID_CARD.w * k} height={ID_CARD.h * k} />
                    </View>
                  ))
                }
              </SheetCanvas>
            </View>
          ) : null}
        </Animated.View>
      )}
    </Screen>
  );
}

/**
 * The photo inside a frame of the print's shape. Pan and pinch run on the UI thread;
 * the final crop goes back to React when the finger lifts. No helper functions inside
 * the worklets: the React Compiler would hoist them off the UI thread.
 */
function CropFrame({
  uri,
  imageAspect,
  frameAspect,
  initial,
  onCommit,
}: {
  uri: string;
  imageAspect: number;
  frameAspect: number;
  initial: Crop;
  onCommit: (crop: Crop) => void;
}) {
  const frameW = Math.min(240, 300 * frameAspect);
  const frameH = frameW / frameAspect;
  const { cw, ch } = coverFactors(imageAspect, frameAspect);
  const start = clampCrop(initial, cw, ch);
  const scale = useSharedValue(start.scale);
  const tx = useSharedValue(start.x);
  const ty = useSharedValue(start.y);
  const fromScale = useSharedValue(1);
  const fromX = useSharedValue(0);
  const fromY = useSharedValue(0);

  const pan = Gesture.Pan()
    .minDistance(2)
    .averageTouches(true)
    .onStart(() => {
      'worklet';
      fromX.set(tx.get());
      fromY.set(ty.get());
    })
    .onUpdate((event) => {
      'worklet';
      const mx = Math.max(0, (cw * scale.get() - 1) / 2);
      const my = Math.max(0, (ch * scale.get() - 1) / 2);
      tx.set(Math.min(mx, Math.max(-mx, fromX.get() + event.translationX / frameW)));
      ty.set(Math.min(my, Math.max(-my, fromY.get() + event.translationY / frameH)));
    })
    .onEnd(() => {
      'worklet';
      scheduleOnRN(onCommit, { scale: scale.get(), x: tx.get(), y: ty.get() });
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      'worklet';
      fromScale.set(scale.get());
    })
    .onUpdate((event) => {
      'worklet';
      const next = Math.min(MAX_ZOOM, Math.max(1, fromScale.get() * event.scale));
      const mx = Math.max(0, (cw * next - 1) / 2);
      const my = Math.max(0, (ch * next - 1) / 2);
      scale.set(next);
      tx.set(Math.min(mx, Math.max(-mx, tx.get())));
      ty.set(Math.min(my, Math.max(-my, ty.get())));
    })
    .onEnd(() => {
      'worklet';
      scheduleOnRN(onCommit, { scale: scale.get(), x: tx.get(), y: ty.get() });
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  const photoStyle = useAnimatedStyle(() => {
    const width = cw * scale.get();
    const height = ch * scale.get();
    return {
      width: width * frameW,
      height: height * frameH,
      left: ((1 - width) / 2 + tx.get()) * frameW,
      top: ((1 - height) / 2 + ty.get()) * frameH,
    };
  });

  return (
    <GestureHandlerRootView style={styles.cropRoot}>
      <GestureDetector gesture={gesture}>
        <View collapsable={false} style={[styles.frame, { width: frameW, height: frameH }]} accessibilityLabel="Photo crop. Drag to move, pinch to zoom.">
          <Animated.View style={[styles.cropPhoto, photoStyle]}>
            <Image source={{ uri }} contentFit="fill" style={StyleSheet.absoluteFill} />
          </Animated.View>
          <View pointerEvents="none" style={styles.faceGuide} />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

/** A photo turned in 90° steps, covering a width × height box. */
function TurnedPhoto({ uri, rotation, width, height }: { uri: string; rotation: number; width: number; height: number }) {
  const turned = rotation % 180 !== 0;
  const boxW = turned ? height : width;
  const boxH = turned ? width : height;
  return (
    <Image
      source={{ uri }}
      contentFit="cover"
      style={{
        position: 'absolute',
        width: boxW,
        height: boxH,
        left: (width - boxW) / 2,
        top: (height - boxH) / 2,
        transform: [{ rotate: `${rotation}deg` }],
      }}
    />
  );
}

const CARD_PREVIEW_W = 256;
const CARD_PREVIEW_H = (CARD_PREVIEW_W * ID_CARD.h) / ID_CARD.w;

function SideCard({
  title,
  side,
  onPick,
  onTurn,
  onRemove,
}: {
  title: string;
  side: Side | null;
  onPick: (camera: boolean) => void;
  onTurn: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={controlStyles.card}>
      <View style={styles.sideHead}>
        <ThemedText type="subheading">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          85.6 × 54 mm
        </ThemedText>
      </View>
      <View style={[styles.cardPreview, !side && styles.cardEmpty]}>
        {side ? (
          <TurnedPhoto uri={side.photo.uri} rotation={side.rotation} width={CARD_PREVIEW_W} height={CARD_PREVIEW_H} />
        ) : (
          <>
            <AppIcon name="id-card" size={30} color={Colors.light.textSecondary} />
            <ThemedText type="caption" themeColor="textSecondary">
              Photo or scan of the {title.toLowerCase()}
            </ThemedText>
          </>
        )}
      </View>
      <View style={styles.row}>
        {side ? (
          <>
            <SmallButton icon="refresh" label="Turn" onPress={onTurn} />
            <SmallButton icon="images" label="Change" onPress={() => onPick(false)} />
            <SmallButton icon="close" label="Remove" onPress={onRemove} />
          </>
        ) : (
          <>
            <SmallButton icon="images" label="Gallery" onPress={() => onPick(false)} />
            <SmallButton icon="camera" label="Camera" onPress={() => onPick(true)} />
          </>
        )}
      </View>
    </View>
  );
}

function SizeRow({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <View style={styles.sizeRow}>
      <View style={styles.flex}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          millimetres
        </ThemedText>
      </View>
      <Stepper label={label} value={value} min={min} max={max} onChange={onChange} />
    </View>
  );
}

function SmallButton({ icon, label, onPress }: { icon: AppIconName; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} style={styles.smallButton}>
      <AppIcon name={icon} size={18} color={Colors.light.text} />
      <ThemedText type="smallBold">{label}</ThemedText>
    </AnimatedPressable>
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
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  smallButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
  },
  cropRoot: {
    alignItems: 'center',
  },
  frame: {
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
  },
  cropPhoto: {
    position: 'absolute',
  },
  faceGuide: {
    position: 'absolute',
    left: '21%',
    width: '58%',
    top: '10%',
    height: '70%',
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.95)',
    boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.25)',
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
  tile: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: Colors.light.background,
  },
  tileCut: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.text,
  },
  card: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: Colors.light.background,
  },
  cardGuide: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.text,
  },
  sideHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cardPreview: {
    alignSelf: 'center',
    width: CARD_PREVIEW_W,
    height: CARD_PREVIEW_H,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: Colors.light.background,
  },
  cardEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.light.borderStrong,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  center: {
    textAlign: 'center',
  },
})
);
