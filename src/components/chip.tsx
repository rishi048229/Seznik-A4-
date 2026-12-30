import { StyleSheet, Text } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';

type Props = {
  label: string;
  selected?: boolean;
  icon?: AppIconName;
  onPress: () => void;
};

export function Chip({ label, selected, icon, onPress }: Props) {
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : styles.idle]}>
      {icon ? (
        <AppIcon
          name={icon}
          selected={selected}
          size={16}
          color={selected ? Colors.light.onPrimary : Colors.light.text}
          accent={selected ? Colors.light.onPrimary : Colors.light.primary}
        />
      ) : null}
      <Text maxFontSizeMultiplier={1.3} style={[styles.label, selected ? styles.labelSelected : styles.labelIdle]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  chip: {
    paddingHorizontal: Spacing.three,
    minHeight: 48,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  idle: {
    backgroundColor: Glass.fillStrong,
    borderColor: Glass.border,
    boxShadow: '0 4px 12px rgba(0, 92, 42, 0.06)',
  },
  selected: {
    backgroundColor: Colors.light.primarySolid,
    borderColor: Colors.light.primarySolid,
    boxShadow: '0 6px 16px rgba(0, 132, 59, 0.28)',
  },
  label: {
    fontFamily: BrandFonts.semibold,
    fontSize: 13,
  },
  labelIdle: {
    color: Colors.light.text,
  },
  labelSelected: {
    color: Colors.light.onPrimary,
  },
})
);
