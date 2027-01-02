import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { FieldRow, FormField } from '@/components/form/form-field';
import { FormActionBar } from '@/components/form/form-actions';
import { ActionRow, controlStyles, Segmented, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { shareFileAny } from '@/lib/convert/phone-files';
import { Alert, showError, toast, withLoading } from '@/lib/dialog';
import { clampExamCrop, CUSTOM_START, EXAM_PRESETS, fitProblem, kbRange, kbText, looksSoft, PRESETS_READ, presetsFor, specProblem, zoomLimits, type ExamKind, type ExamSpec } from '@/lib/exam-photo';
import { clearExamFiles, makeExamJpeg, openExamImage, type ExamFile, type ExamImage } from '@/lib/exam-photo-phone';
import { saveFileToPhone } from '@/lib/extract/save';
import { coverFactors, DEFAULT_CROP, type Crop } from '@/lib/printables/id-photos';
import { pickPhotos } from '@/lib/printables/image-data';
import { canRemoveBackground, getVision } from '@/lib/vision-shim';

/**
 * Photo and signature for exam and job forms (/exam-photo): the exact pixels and KB a form asks for. Everything
 * happens on the phone; the numbers on the result card are read back from the finished file.
 */

type Typed = { w: string; h: string; minKb: string; maxKb: string };

const typed = (s: ExamSpec): Typed => ({ w: String(s.w), h: String(s.h), minKb: String(s.minKb), maxKb: String(s.maxKb) });
const digits = (text: string) => text.replace(/[^\d]/g, '').slice(0, 5);

export default function ExamPhotoScreen() {
  const router = useRouter();
  const [kind, setKind] = useState<ExamKind>('photo');
  const [presetId, setPresetId] = useState('upsc');
  const [custom, setCustom] = useState<Record<ExamKind, Typed>>({ photo: typed(CUSTOM_START.photo), signature: typed(CUSTOM_START.signature) });
  const [image, setImage] = useState<ExamImage | null>(null);
  /** The same photo on plain white, once it has been made. */
  const [white, setWhite] = useState<{ of: string; image: ExamImage } | null>(null);
  const [whiteOn, setWhiteOn] = useState(false);
  const [clean, setClean] = useState(true);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);
  const [cropVersion, setCropVersion] = useState(0);
  const [file, setFile] = useState<ExamFile | null>(null);
  const visionReady = canRemoveBackground();

  const choices = presetsFor(kind);
  const preset = EXAM_PRESETS.find((p) => p.id === presetId && p[kind]);
  const mine = custom[kind];
  const spec: ExamSpec = preset?.[kind] ?? { w: Number(mine.w), h: Number(mine.h), minKb: Number(mine.minKb || 0), maxKb: Number(mine.maxKb) };
  const problem = specProblem(spec);
  const aspect = problem ? CUSTOM_START[kind].w / CUSTOM_START[kind].h : spec.w / spec.h;
  const shown = image && kind === 'photo' && whiteOn && white?.of === image.uri ? white.image : image;

  function resetCrop() {
    setCrop(DEFAULT_CROP);
    setCropVersion((v) => v + 1);
    setFile(null);
  }

  function chooseKind(next: ExamKind) {
    setKind(next);
    // A form that has no upload of this kind (SSC and RRB take the photo live) gives way to the first that has.
    if (presetId !== 'custom' && !EXAM_PRESETS.some((p) => p.id === presetId && p[next])) setPresetId(presetsFor(next)[0].id);
    // The picture was of the other thing.
    setImage(null);
    setWhiteOn(false);
    resetCrop();
  }

  function choosePreset(id: string) {
    setPresetId(id);
    resetCrop();
  }

  /** Start the custom boxes from the form's numbers. */
  function editNumbers() {
    setCustom({ ...custom, [kind]: typed(spec) });
    setPresetId('custom');
    setFile(null);
  }

  async function pick(camera: boolean) {
    const done = await attempt(async () => {
      const [picked] = await pickPhotos({ camera });
      if (!picked) return;
      const opened = await withLoading('Opening the photo…', () => openExamImage(picked.uri));
      clearExamFiles(opened.uri);
      setImage(opened);
      setWhite(null);
      setWhiteOn(false);
      resetCrop();
    });
    if (!done.ok) showError(camera ? 'Could not open the camera' : 'Could not open this photo', done.error, 'Try another photo.');
  }

  async function turn() {
    if (!image) return;
    const done = await attempt(() => openExamImage(image.uri, 90));
    if (!done.ok) {
      showError('Could not turn the photo', done.error, 'Try another photo.');
      return;
    }
    setImage(done.value);
    setWhite(null);
    setWhiteOn(false);
    resetCrop();
  }

  async function toggleWhite(next: boolean) {
    setFile(null);
    if (!next || !image || white?.of === image.uri) {
      setWhiteOn(next);
      return;
    }
    const vision = getVision();
    if (!vision) return;
    const done = await attempt(() =>
      withLoading('Making the background white…', async () => {
        const cut = await vision.removeBackground(image.uri, { background: '#FFFFFF' });
        return openExamImage(cut.uri);
      })
    );
    if (!done.ok) {
      showError('Could not clean the background', done.error, 'Try a photo with a plainer background.');
      return;
    }
    setWhite({ of: image.uri, image: done.value });
    setWhiteOn(true);
  }

  async function make() {
    if (!shown || problem) return;
    const done = await attempt(() => withLoading('Making the file…', () => makeExamJpeg(shown, crop, kind, spec, kind === 'signature' && clean)));
    if (!done.ok) {
      showError('Could not make the file', done.error, 'Try another photo.');
      return;
    }
    const { result, file: made } = done.value;
    if (!result.ok) {
      Alert.alert('This size is not possible', fitProblem(spec, result));
      return;
    }
    setFile(made ?? null);
    if (made?.noInk) toast({ message: 'No signature was seen in the frame, so the picture was left as it is.', tone: 'warning' });
  }

  async function save() {
    if (!file) return;
    const done = await attempt(() => saveFileToPhone(file.uri, fileName(), 'image/jpeg'));
    if (!done.ok) showError('Could not save the file', done.error, 'Check the free space and try again.');
    else if (done.value) toast({ message: `Saved in ${done.value}`, tone: 'success' });
  }

  async function share() {
    if (!file) return;
    const done = await attempt(() => shareFileAny(file.uri, 'image/jpeg', fileName()));
    if (!done.ok) showError('Could not share the file', done.error, 'Save it to the phone instead.');
  }

  const fileName = () => `${preset ? `${preset.id}-` : ''}${kind}-${spec.w}x${spec.h}.jpg`;

  const footer = file ? (
    <FormActionBar primary={{ label: 'Save to phone', icon: 'save', onPress: () => void save() }} secondary={[{ label: 'Share', icon: 'share-social', onPress: () => void share() }]} />
  ) : shown ? (
    <FormActionBar
      summary={{ label: problem ? 'Check the size' : `${spec.w} × ${spec.h} px`, value: problem ? 'Not valid yet' : kbRange(spec) }}
      primary={{ label: kind === 'photo' ? 'Make photo' : 'Make signature', icon: 'checkmark-circle', disabled: !!problem, onPress: () => void make() }}
    />
  ) : undefined;

  return (
    <Screen title="Exam form photo" eyebrow="Photos" subtitle="Photo and signature at the exact pixels and KB a form asks for." tabBar={false} backdrop="quiet" footer={footer}>
      <Segmented
        options={[
          { value: 'photo', label: 'Photo' },
          { value: 'signature', label: 'Signature' },
        ]}
        value={kind}
        onChange={chooseKind}
      />

      <View style={controlStyles.card}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.chipRow} contentContainerStyle={styles.chips} accessibilityLabel="Form">
          {[...choices, { id: 'custom', label: 'My own size' }].map((p) => {
            const on = preset ? preset.id === p.id : p.id === 'custom';
            return (
              <AnimatedPressable key={p.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={p.label} onPress={() => choosePreset(p.id)} style={[styles.chip, on && styles.chipOn]}>
                <ThemedText type="smallBold" style={on ? styles.chipTextOn : undefined}>
                  {p.label}
                </ThemedText>
              </AnimatedPressable>
            );
          })}
        </ScrollView>
        {preset ? (
          <View style={styles.specRow}>
            <View style={styles.flex}>
              <ThemedText type="smallBold">
                {spec.w} × {spec.h} pixels · {kbRange(spec)}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {preset[kind]?.note}
              </ThemedText>
            </View>
            <AnimatedPressable accessibilityLabel="Change the numbers" onPress={editNumbers} style={styles.edit}>
              <ThemedText type="smallBold" style={styles.link}>
                Change
              </ThemedText>
            </AnimatedPressable>
          </View>
        ) : (
          <>
            <FieldRow>
              {NUMBERS.slice(0, 2).map((n) => (
                <FormField key={n.key} label={n.label} kind="number" value={mine[n.key]} onChangeText={(text) => (setCustom({ ...custom, [kind]: { ...mine, [n.key]: digits(text) } }), setFile(null))} />
              ))}
            </FieldRow>
            <FieldRow>
              {NUMBERS.slice(2).map((n) => (
                <FormField key={n.key} label={n.label} kind="number" value={mine[n.key]} onChangeText={(text) => (setCustom({ ...custom, [kind]: { ...mine, [n.key]: digits(text) } }), setFile(null))} />
              ))}
            </FieldRow>
            {problem ? (
              <ThemedText type="caption" style={styles.bad}>
                {problem}
              </ThemedText>
            ) : null}
          </>
        )}
      </View>

      {file ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
          <View style={styles.specRow}>
            <AppIcon name="checkmark-circle" size={26} color={Colors.light.primary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">
                {file.width} × {file.height} pixels · {kbText(file.bytes)}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                JPEG, {file.bytes.toLocaleString('en-IN')} bytes, measured from the finished file
              </ThemedText>
            </View>
          </View>
          <Image source={{ uri: file.uri }} contentFit="contain" style={[styles.made, { aspectRatio: file.width / file.height, width: file.width >= file.height ? '100%' : undefined, height: file.width >= file.height ? undefined : 260 }]} />
          {file.padded ? (
            <ThemedText type="caption" themeColor="textSecondary">
              The picture alone was under {spec.minKb} KB, so blank filler was added to the file. The picture is not changed.
            </ThemedText>
          ) : null}
          {shown && looksSoft(spec, shown, crop) ? (
            <ThemedText type="caption" themeColor="textSecondary">
              The part you chose is small, so it may look soft. A closer photo will be sharper.
            </ThemedText>
          ) : null}
          <SmallButton icon="crop" label="Move or zoom again" onPress={() => setFile(null)} />
        </Animated.View>
      ) : shown ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
          <ThemedText type="caption" themeColor="textSecondary">
            {kind === 'photo' ? 'Line the face up with the oval. Drag to move, pinch to zoom.' : 'Fill the frame with the signature. Drag to move, pinch to zoom.'}
          </ThemedText>
          <CropFrame key={`${shown.uri}-${aspect}-${cropVersion}`} image={shown} kind={kind} frameAspect={aspect} initial={crop} onCommit={setCrop} />
          <View style={styles.row}>
            <SmallButton icon="rotatePage" label="Turn" onPress={() => void turn()} />
            <SmallButton icon="refresh" label="Reset" onPress={resetCrop} />
            <SmallButton icon="images" label="Change" onPress={() => void pick(false)} />
          </View>
          {kind === 'signature' ? (
            <ToggleRow title="Dark ink on white" hint="Removes shadows and the paper colour" icon="color-wand" value={clean} onChange={setClean} />
          ) : visionReady ? (
            <ToggleRow title="White background" hint="Removes what is behind you" icon="color-wand" value={whiteOn} onChange={(next) => void toggleWhite(next)} />
          ) : null}
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.pickers}>
          <PickTile icon="image" title={kind === 'photo' ? 'Pick a photo' : 'Pick a signature photo'} hint={kind === 'photo' ? 'Recent, front-facing, plain background' : 'Signed on plain white paper'} onPress={() => void pick(false)} />
          <PickTile icon="camera" title={kind === 'photo' ? 'Take a photo' : 'Photograph the signature'} hint={kind === 'photo' ? 'Stand against a plain wall' : 'Black ink, good light, no shadow'} onPress={() => void pick(true)} />
        </Animated.View>
      )}

      <ThemedText type="caption" themeColor="textSecondary">
        {preset ? `From the ${preset.from}, read on ${PRESETS_READ}. ` : ''}Sizes change: check your own form’s notice before you upload. {kind === 'photo' ? 'SSC and Railway RRB take your photo live in the form, so they are under Signature only. ' : ''}Your photo stays on this phone.
        {preset ? (
          <ThemedText type="caption" style={styles.link} accessibilityRole="link" onPress={() => void Linking.openURL(preset.source).catch((cause: unknown) => showError('Could not open the notice', cause, 'Check your internet connection.'))}>
            {' '}
            Open the notice
          </ThemedText>
        ) : null}
      </ThemedText>

      <ActionRow art="idPhoto" title="Print passport photos" hint="Many on one A4, at the exact size" onPress={() => router.push('/id-photos' as Href)} />
    </Screen>
  );
}

const NUMBERS: { key: keyof Typed; label: string }[] = [
  { key: 'w', label: 'Width (pixels)' },
  { key: 'h', label: 'Height (pixels)' },
  { key: 'minKb', label: 'Smallest KB' },
  { key: 'maxKb', label: 'Largest KB' },
];

/**
 * The photo inside a frame of the form's shape. As on the ID photos screen: pan and pinch run on the UI thread, the
 * crop goes back to React when the finger lifts, and no helper functions are called inside the worklets.
 */
function CropFrame({ image, kind, frameAspect, initial, onCommit }: { image: ExamImage; kind: ExamKind; frameAspect: number; initial: Crop; onCommit: (crop: Crop) => void }) {
  const frameW = Math.min(300, 290 * frameAspect);
  const frameH = frameW / frameAspect;
  const imageAspect = image.width / image.height;
  const { cw, ch } = coverFactors(imageAspect, frameAspect);
  const limits = zoomLimits(kind, imageAspect, frameAspect);
  const minZoom = limits.min;
  const maxZoom = limits.max;
  const start = clampExamCrop(initial, cw, ch, limits);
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
      const mx = Math.abs(cw * scale.get() - 1) / 2;
      const my = Math.abs(ch * scale.get() - 1) / 2;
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
      const next = Math.min(maxZoom, Math.max(minZoom, fromScale.get() * event.scale));
      const mx = Math.abs(cw * next - 1) / 2;
      const my = Math.abs(ch * next - 1) / 2;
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
            <Image source={{ uri: image.uri }} contentFit="fill" style={StyleSheet.absoluteFill} />
          </Animated.View>
          {kind === 'photo' ? <View pointerEvents="none" style={styles.faceGuide} /> : null}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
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
      <StoryIcon name={icon} size={42} />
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
    chipRow: { marginHorizontal: -Spacing.three, flexGrow: 0 },
    chips: { gap: 8, paddingHorizontal: Spacing.three },
    chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.light.borderStrong, backgroundColor: Colors.light.surface },
    chipOn: { borderColor: Colors.light.primary, backgroundColor: Colors.light.primary },
    chipTextOn: { color: Colors.light.onPrimary },
    specRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    flex: { flex: 1, minWidth: 0, gap: 2 },
    edit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
    link: { color: Colors.light.primaryInk },
    bad: { color: Colors.light.danger },
    pickers: { gap: Spacing.two },
    pick: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Glass.solidBorder, boxShadow: Glass.shadow },
    row: { flexDirection: 'row', gap: 8 },
    smallButton: { flex: 1, minHeight: 46, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.borderStrong },
    cropRoot: { alignItems: 'center' },
    frame: { overflow: 'hidden', borderRadius: 4, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.light.borderStrong },
    cropPhoto: { position: 'absolute' },
    faceGuide: { position: 'absolute', left: '19%', width: '62%', top: '10%', height: '72%', borderRadius: 999, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255, 255, 255, 0.95)', boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.25)' },
    made: { alignSelf: 'center', maxWidth: '100%', backgroundColor: '#FFFFFF', borderRadius: 4, borderWidth: 1, borderColor: Colors.light.borderStrong },
  })
);
