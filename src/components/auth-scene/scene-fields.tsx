import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Path, Svg } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { openLink } from '@/lib/open-link';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Brand, BrandFonts, Colors, byScheme } from '@/constants/theme';
import { websiteUrl } from '@/lib/sync/config';
import { useUiPrefs } from '@/lib/ui-prefs';

/*
 * Form pieces for the sign-in sheet: underlined fields with a pen-stroke focus line, show/hide for passwords,
 * a strength meter, 6 code boxes, the primary button (a signature is written across it while busy), ghost
 * buttons and links. They only render; the screens own the values and the auth logic.
 */

/** Colours of the paper sheet (also used by the shell). */
export function sheetColors() {
  return {
    paper: byScheme('#FFFDF8', '#141414'),
    paper2: byScheme('#F3F6F1', '#1F1F1F'),
    ink: Colors.light.text,
    sub: Colors.light.textSecondary,
    line: byScheme('#D9DFDB', '#2C2C2C'),
    green: Brand.green,
    greenInk: byScheme('#007A36', '#00B451'),
    danger: byScheme('#C93D26', '#FF8068'),
    stampGreen: byScheme('#0A8A40', '#00B451'),
    stampRed: byScheme('#CC3B2A', '#FF7A64'),
  };
}

type FieldProps = {
  label: string;
  hint?: string;
  error?: string | null;
  /** A password: hides the text and adds a show/hide button. */
  secure?: boolean;
} & Omit<ComponentProps<typeof TextInput>, 'secureTextEntry' | 'style'>;

export function SceneField({ label, hint, error, secure, onFocus, onBlur, ...rest }: FieldProps) {
  const c = sheetColors();
  const { reduceMotion } = useUiPrefs();
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);
  const line = useSharedValue(0);
  const on = focused || !!error;
  useEffect(() => {
    line.value = reduceMotion ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: on ? 480 : 220, easing: Easing.out(Easing.back(1.4)) });
  }, [on, reduceMotion, line]);
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: line.value }] }));
  const color = error ? c.danger : focused ? c.greenInk : c.sub;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color }]}>{label.toUpperCase()}</Text>
      <View style={[styles.row, { borderBottomColor: on ? 'transparent' : c.line }]}>
        <TextInput
          placeholderTextColor={byScheme('rgba(86,96,89,0.55)', 'rgba(154,168,161,0.55)')}
          style={[styles.input, { color: c.ink }]}
          secureTextEntry={secure && !show}
          accessibilityLabel={label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={8} onPress={() => setShow(!show)} style={styles.eye}>
            <AppIcon name={show ? 'eye-off' : 'eye'} size={20} color={c.sub} />
          </Pressable>
        ) : null}
        <Animated.View style={[styles.line, { backgroundColor: error ? c.danger : c.green }, lineStyle]} />
      </View>
      {error ? (
        <Text style={[styles.err, { color: c.danger }]} accessibilityLiveRegion="polite">
          ⚠ {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: c.sub }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Four bars under a new password. Only a guide: the rules come from passwordProblem(). */
export function StrengthMeter({ password }: { password: string }) {
  const c = sheetColors();
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  if (password.length < 8) score = Math.min(score, 1);
  const label = password ? ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][score] : '';
  const fill = score <= 1 ? c.danger : score === 2 ? '#E0A100' : c.green;
  return (
    <View style={styles.strength} accessibilityLabel={label ? `Password strength: ${label}` : undefined}>
      <View style={styles.bars}>
        {[0, 1, 2, 3].map((b) => (
          <View key={b} style={[styles.bar, { backgroundColor: score > b ? fill : c.line }]} />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color: c.sub }]}>{label}</Text>
    </View>
  );
}

/** Six boxes for a one-time code. One hidden input underneath takes the typing, pasting and SMS autofill. */
export function CodeBoxes({ label = '6-digit code', value, onChange, disabled, sms }: { label?: string; value: string; onChange: (value: string) => void; disabled?: boolean; sms?: boolean }) {
  const c = sheetColors();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  // A wrong code is cleared: put the keyboard back on the first box.
  useEffect(() => {
    if (!disabled) input.current?.focus();
  }, [disabled]);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: focused ? c.greenInk : c.sub }]}>{label.toUpperCase()}</Text>
      <Pressable accessible={false} onPress={() => input.current?.focus()} style={styles.otp}>
        {Array.from({ length: 6 }, (_, i) => {
          const active = focused && (i === value.length || (i === 5 && value.length === 6));
          return (
            <View key={i} style={[styles.otpBox, { backgroundColor: active ? c.paper : c.paper2, borderColor: active ? c.green : c.line, transform: [{ translateY: active ? -3 : 0 }] }]}>
              <Text style={[styles.otpDigit, { color: c.ink }]}>{value[i] ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={value}
          onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
          editable={!disabled}
          autoComplete={sms ? 'sms-otp' : 'one-time-code'}
          textContentType="oneTimeCode"
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          caretHidden
          style={styles.otpInput}
        />
      </Pressable>
    </View>
  );
}

/** The step's error from the server; the shell stamps REJECTED at the same time. */
export function SceneError({ message }: { message: string | null }) {
  const c = sheetColors();
  if (!message) return null;
  return (
    <Text style={[styles.errBlock, { color: c.danger }]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      ⚠ {message}
    </Text>
  );
}

export function SceneNote({ children }: { children: ReactNode }) {
  return <Text style={[styles.note, { color: sheetColors().sub }]}>{children}</Text>;
}

const SIGN_PATH = 'M6 29C12 6 26 3 24 19C23 31 13 35 18 23C24 9 35 15 33 26C41 13 47 13 47 24C53 11 63 11 61 24C71 13 79 13 79 26C87 11 97 11 95 24L103 11L105 28C113 20 121 18 125 26C142 31 172 31 214 17';
const SIGN_LENGTH = 560;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** A signature written across the button while it is busy. */
function Signature({ still }: { still: boolean }) {
  const offset = useSharedValue(still ? 0 : SIGN_LENGTH);
  useEffect(() => {
    if (still) return;
    offset.value = withRepeat(
      withSequence(withTiming(0, { duration: 1150, easing: Easing.bezier(0.5, 0.1, 0.4, 1) }), withDelay(450, withTiming(SIGN_LENGTH, { duration: 0 }))),
      -1,
    );
  }, [still, offset]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <Svg width={190} height={34} viewBox="0 0 220 40">
      <AnimatedPath d={SIGN_PATH} stroke="#04140A" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={SIGN_LENGTH} animatedProps={props} />
    </Svg>
  );
}

export function SceneButton({ label, busy, disabled, onPress }: { label: string; busy?: boolean; disabled?: boolean; onPress: () => void }) {
  const { reduceMotion } = useUiPrefs();
  const off = Boolean(disabled) && !busy;
  return (
    <AnimatedPressable onPress={onPress} disabled={busy || disabled} accessibilityLabel={label} accessibilityState={{ busy: Boolean(busy) }} style={[styles.btn, off && styles.btnOff]}>
      {busy ? <Signature still={reduceMotion} /> : <Text style={styles.btnLabel}>{label}</Text>}
    </AnimatedPressable>
  );
}

export function GhostButton({ label, icon, onPress, disabled }: { label: string; icon?: AppIconName; onPress: () => void; disabled?: boolean }) {
  const c = sheetColors();
  return (
    <AnimatedPressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={[styles.ghost, { borderColor: c.line }, disabled && styles.btnOff]}>
      {icon ? <AppIcon name={icon} size={18} color={c.ink} /> : null}
      <Text style={[styles.ghostLabel, { color: c.ink }]}>{label}</Text>
    </AnimatedPressable>
  );
}

export function SceneLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} disabled={disabled} hitSlop={8}>
      <Text style={[styles.link, { color: sheetColors().greenInk }, disabled && styles.btnOff]}>{label}</Text>
    </Pressable>
  );
}

export function OrDivider() {
  const c = sheetColors();
  return (
    <View style={styles.or}>
      <View style={[styles.orLine, { backgroundColor: c.line }]} />
      <Text style={[styles.orText, { color: c.sub }]}>or</Text>
      <View style={[styles.orLine, { backgroundColor: c.line }]} />
    </View>
  );
}

export function SceneFoot({ children }: { children: ReactNode }) {
  return <View style={styles.foot}>{children}</View>;
}

export function FootText({ children }: { children: ReactNode }) {
  return <Text style={[styles.footText, { color: sheetColors().sub }]}>{children}</Text>;
}

/** What signing in agrees to. The pages are on the website; without its address in this build, plain words. */
export function AgreeNote() {
  const site = websiteUrl();
  const link = (path: string, label: string) => (
    <Text accessibilityRole="link" onPress={site ? () => void openLink(`${site}${path}`) : undefined} style={{ color: sheetColors().greenInk, fontFamily: BrandFonts.semibold }}>
      {label}
    </Text>
  );
  return (
    <Text style={[styles.agree, { color: sheetColors().sub }]}>
      By continuing you agree to the {link('/terms', 'Terms and conditions')}, {link('/user-policy', 'User policy')} and {link('/privacy', 'Privacy policy')}.
    </Text>
  );
}

const styles = StyleSheet.create({
  agree: { marginTop: 14, textAlign: 'center', fontFamily: BrandFonts.regular, fontSize: 12, lineHeight: 18 },
  field: { marginTop: 14 },
  label: { fontFamily: BrandFonts.bold, fontSize: 11, letterSpacing: 1, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5 },
  input: { flex: 1, minHeight: 46, paddingVertical: 10, paddingHorizontal: 2, fontFamily: BrandFonts.medium, fontSize: 16 },
  eye: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', left: 0, right: 0, bottom: -2, height: 3, borderRadius: 3, transformOrigin: 'left', transform: [{ scaleX: 0 }] },
  err: { marginTop: 6, fontFamily: BrandFonts.semibold, fontSize: 12.5, lineHeight: 17 },
  hint: { marginTop: 6, fontFamily: BrandFonts.regular, fontSize: 12, lineHeight: 16 },
  errBlock: { marginTop: 14, fontFamily: BrandFonts.semibold, fontSize: 13, lineHeight: 18 },
  note: { marginTop: 12, fontFamily: BrandFonts.regular, fontSize: 13, lineHeight: 19 },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, minHeight: 14 },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 4, borderRadius: 3 },
  strengthLabel: { minWidth: 60, textAlign: 'right', fontFamily: BrandFonts.semibold, fontSize: 12 },
  otp: { flexDirection: 'row', gap: 8, marginTop: 10 },
  otpBox: { flex: 1, height: 54, borderWidth: 1.5, borderBottomWidth: 3, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  otpDigit: { fontFamily: BrandFonts.black, fontSize: 24 },
  otpInput: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.02, color: 'transparent' },
  btn: {
    height: 52,
    marginTop: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00B451',
    boxShadow: '0 8px 18px -8px rgba(0, 120, 56, 0.7)',
  },
  btnOff: { opacity: 0.55 },
  btnLabel: { color: '#04140A', fontFamily: BrandFonts.black, fontSize: 15.5, letterSpacing: 0.2 },
  ghost: { height: 48, marginTop: 10, borderRadius: 12, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  ghostLabel: { fontFamily: BrandFonts.bold, fontSize: 14.5 },
  link: { fontFamily: BrandFonts.bold, fontSize: 13.5, paddingVertical: 2 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  orLine: { flex: 1, height: 1 },
  orText: { fontFamily: BrandFonts.semibold, fontSize: 12 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 16 },
  footText: { fontFamily: BrandFonts.regular, fontSize: 13.5 },
});
