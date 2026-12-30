import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { BrandFonts } from '@/constants/theme';
import { kindOfFile, type CloudFile } from '@/lib/cloud-files';
import { FOLDER_ART, FOLDER_COLORS, PAPER_MARKS, type Folder } from '@/lib/cloud-folders';
import { useUiPrefs } from '@/lib/ui-prefs';

/** How long a tapped folder is seen opening before its files show. */
export const FOLDER_OPENING_MS = 380;

type Pose = { x: number; y: number; turn: number };
type Props = {
  folder: Pick<Folder, 'label' | 'color' | 'note'>;
  files: CloudFile[];
  count?: number;
  width: number;
  open?: boolean;
  /** Starts open and closes (the folder just left). */
  closing?: boolean;
  /** The paper being looked at: it comes out straight and larger. */
  lifted?: string | null;
  /** Makes the papers buttons. */
  onPaper?: (file: CloudFile) => void;
};

/** A folder with up to three of its files in it. Open: the flap tips forward, the papers rise and fan out. */
export function CloudFolder({ folder, files, count, width, open = false, closing = false, lifted, onPaper }: Props) {
  const { reduceMotion } = useUiPrefs();
  const k = width / FOLDER_ART.width;
  const color = FOLDER_COLORS[folder.color];
  // Oldest at the back, so the newest file is in front.
  const papers = files.slice(0, 3).reverse();
  const poses: readonly Pose[] = papers.length ? FOLDER_ART.papers[papers.length - 1] : [];
  const flap = useSharedValue(closing ? 1 : 0);
  useEffect(() => {
    const to = open ? 1 : 0;
    flap.set(reduceMotion ? to : withTiming(to, { duration: 380, easing: Easing.out(Easing.cubic) }));
  }, [flap, open, reduceMotion]);
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateX: `${flap.get() * FOLDER_ART.tilt}deg` }] }));
  const note = useAnimatedStyle(() => ({ transform: [{ rotate: `${5 - flap.get() * 9}deg` }] }));
  return (
    <View style={{ width, height: FOLDER_ART.height * k }}>
      <Svg width={width} height={FOLDER_ART.height * k} viewBox={`0 0 ${FOLDER_ART.width} ${FOLDER_ART.height}`} style={StyleSheet.absoluteFill}>
        <Path d={FOLDER_ART.back} fill={color.back} />
      </Svg>
      {papers.map((file, i) => (
        <Paper key={file.id} file={file} k={k} pose={poses[i]} rest={(papers.length - 1 - i) * -3} wait={i * 45} open={open} startOpen={closing} lifted={lifted === file.id} still={reduceMotion} onPress={onPaper ? () => onPaper(file) : undefined} />
      ))}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.front,
          { top: FOLDER_ART.front.y * k, height: FOLDER_ART.front.height * k, borderTopLeftRadius: 7 * k, borderTopRightRadius: 7 * k, borderBottomLeftRadius: 4 * k, borderBottomRightRadius: 4 * k, backgroundColor: color.front[1], experimental_backgroundImage: `linear-gradient(180deg, ${color.front[0]}, ${color.front[1]})` },
          front,
        ]}>
        {folder.note ? (
          <Animated.View style={[styles.note, { right: 13 * k, top: 12 * k, paddingHorizontal: 6 * k, paddingTop: 7 * k, paddingBottom: 5 * k }, note]}>
            <Text allowFontScaling={false} style={[styles.noteText, { fontSize: Math.max(9, 10 * k) }]}>
              {folder.note}
            </Text>
          </Animated.View>
        ) : null}
        <View style={[styles.label, { left: 12 * k, bottom: 12 * k, maxWidth: (count === undefined ? 142 : 114) * k, minWidth: 72 * k, paddingHorizontal: 7 * k, paddingVertical: 4 * k, borderRadius: 3 * k }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { fontSize: Math.max(12.5, 14.5 * k) }]}>
            {folder.label}
          </Text>
          {count === undefined ? null : (
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.count, { fontSize: Math.max(10.5, 10.5 * k) }]}>
              {count ? `${count} ${count === 1 ? 'file' : 'files'}` : 'Empty'}
            </Text>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

function move(value: SharedValue<number>, to: number, wait: number, still: boolean) {
  value.set(still ? to : withDelay(wait, withSpring(to, { damping: 15, stiffness: 150, mass: 0.8 })));
}

function Paper({ file, k, pose, rest, wait, open, startOpen, lifted, still, onPress }: { file: CloudFile; k: number; pose: Pose; rest: number; wait: number; open: boolean; startOpen: boolean; lifted: boolean; still: boolean; onPress?: () => void }) {
  const out = useSharedValue(startOpen ? 1 : 0);
  const lift = useSharedValue(0);
  useEffect(() => move(out, open ? 1 : 0, wait, still), [open, out, still, wait]);
  useEffect(() => move(lift, lifted ? 1 : 0, 0, still), [lift, lifted, still]);
  const style = useAnimatedStyle(() => {
    const o = out.get();
    const l = lift.get();
    return {
      transform: [
        { translateX: pose.x * k * o * (1 - l) },
        { translateY: (rest + (pose.y - rest) * o - 8 * l) * k },
        { rotate: `${pose.turn * o * (1 - l)}deg` },
        { scale: 1 + 0.12 * l },
      ],
    };
  });
  const { x, y, width, height } = FOLDER_ART.paper;
  return (
    <Animated.View style={[styles.paper, { left: x * k, top: y * k, width: width * k, height: height * k, borderRadius: 3 * k, zIndex: lifted ? 3 : 0 }, style]}>
      <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? `Open ${file.name}` : undefined} importantForAccessibility={onPress ? 'yes' : 'no-hide-descendants'} style={styles.fill}>
        {file.thumb ? (
          <View style={[styles.fill, { padding: 4 * k }]}>
            <Image source={{ uri: `data:image/jpeg;base64,${file.thumb}` }} style={styles.fill} contentFit="cover" />
          </View>
        ) : (
          <Page file={file} k={k} />
        )}
      </Pressable>
    </Animated.View>
  );
}

function Page({ file, k }: { file: CloudFile; k: number }) {
  const mark = PAPER_MARKS[kindOfFile(file)];
  return (
    <View style={{ gap: 5 * k, paddingHorizontal: 9 * k, paddingVertical: 8 * k }}>
      <View style={[styles.mark, { backgroundColor: mark.color, paddingHorizontal: 4 * k, borderRadius: 2.5 * k }]}>
        <Text allowFontScaling={false} style={[styles.markText, { fontSize: 8.5 * k, lineHeight: 12 * k }]}>
          {mark.text}
        </Text>
      </View>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: 11.5 * k, lineHeight: 15 * k }]}>
        {file.name.replace(/\.[a-z0-9]{1,5}$/i, '')}
      </Text>
      {['92%', '100%', '92%', '56%'].map((lineWidth, i) => (
        <View key={i} style={[styles.line, { width: lineWidth as `${number}%`, height: 2.6 * k }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  front: { position: 'absolute', left: 0, right: 0, transformOrigin: 'bottom', boxShadow: '0 -1px 5px rgba(20, 30, 24, 0.16)' },
  paper: { position: 'absolute', overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: StyleSheet.hairlineWidth, borderColor: '#CBD3CE' },
  note: { position: 'absolute', backgroundColor: '#FBE891', transformOrigin: 'top', boxShadow: '0 2px 4px rgba(60, 45, 0, 0.24)' },
  noteText: { fontFamily: BrandFonts.bold, color: '#453A08' },
  label: { position: 'absolute', backgroundColor: '#FFFDF6', boxShadow: '0 1px 3px rgba(20, 30, 24, 0.22)' },
  name: { fontFamily: BrandFonts.bold, color: '#1B2420' },
  count: { fontFamily: BrandFonts.medium, color: '#55625B' },
  mark: { alignSelf: 'flex-start' },
  markText: { fontFamily: BrandFonts.bold, color: '#FFFFFF' },
  title: { fontFamily: BrandFonts.bold, color: '#1B2420' },
  line: { borderRadius: 2, backgroundColor: '#D9DFDB' },
});
