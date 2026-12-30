import { StyleSheet, Text, type ViewStyle } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { BrandFonts, Colors, Glass, Gradients, Radius, Spacing, themedStyles } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: AppIconName;
  selected?: boolean;
  style?: ViewStyle;
  /** Keeps the icon's idle animation running. */
  live?: boolean;
  /** Tighter padding for buttons that share a row (two side by side on a 360 dp phone). */
  compact?: boolean;
  /** Said by the screen reader when the words on the button are shortened. */
  accessibilityLabel?: string;
};

export function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = 'primary',
  icon,
  selected,
  style,
  live,
  compact,
  accessibilityLabel,
}: Props) {
  const onPrimary = variant === 'primary';
  const foreground = onPrimary
    ? Colors.light.onPrimary
    : variant === 'danger'
      ? Colors.light.danger
      : Colors.light.text;
  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.secondary,
        compact && styles.compact,
        disabled && styles.disabled,
        style,
      ]}>
      {icon ? (
        <AppIcon
          name={icon}
          selected={selected ?? onPrimary}
          size={20}
          color={foreground}
          accent={onPrimary ? Colors.light.onPrimary : variant === 'danger' ? Colors.light.danger : Colors.light.primary}
          live={live}
        />
      ) : null}
      {/* Shrinks and wraps at a word (two lines at most) instead of clipping in a half-width button. */}
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.label, { color: foreground }]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    flexDirection: 'row',
    gap: 10,
  },
  primary: {
    backgroundColor: Colors.light.primarySolid,
    experimental_backgroundImage: Gradients.brand,
    boxShadow: '0 10px 24px rgba(0, 132, 59, 0.30)',
  },
  secondary: {
    backgroundColor: Glass.fillStrong,
    borderWidth: 1,
    borderColor: Glass.border,
    boxShadow: Glass.shadow,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.45,
  },
  compact: {
    paddingHorizontal: Spacing.three,
    gap: 6,
  },
  label: {
    fontFamily: BrandFonts.semibold,
    fontSize: 16,
    flexShrink: 1,
    textAlign: 'center',
  },
})
);
