import { Linking, Pressable, Share, StyleSheet, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { ENTITY_LABELS, formatRupees, type EntityKind, type OcrEntity } from '@/lib/ocr';

const ORDER: EntityKind[] = ['phone', 'email', 'url', 'amount', 'date', 'gstin', 'pan', 'ifsc', 'pin'];

const ICONS: Record<EntityKind, AppIconName> = {
  phone: 'call',
  email: 'mail',
  url: 'link',
  amount: 'cash',
  date: 'calendar',
  gstin: 'business',
  pan: 'card',
  ifsc: 'card',
  pin: 'location',
};

function shown(entity: OcrEntity) {
  if (entity.kind === 'amount') return formatRupees(entity.value);
  if (entity.kind === 'gstin' || entity.kind === 'ifsc') return entity.value;
  return entity.text;
}

function hint(entity: OcrEntity) {
  if (entity.kind === 'phone') return 'Tap to call · hold to copy or share';
  if (entity.kind === 'email') return 'Tap to write · hold to copy or share';
  if (entity.kind === 'url') return 'Tap to open · hold to copy or share';
  if (entity.kind === 'gstin') {
    if (!entity.verified) return 'Check digit does not match: a character may be misread';
    return entity.text !== entity.value ? `Read as ${entity.text}, fixed by its check digit` : 'Check digit matches';
  }
  return 'Tap to copy or share';
}

/** Phone numbers, emails, links, dates, ₹ amounts and codes found in the text, as tappable chips. */
export function OcrEntityChips({ entities }: { entities: OcrEntity[] }) {
  if (entities.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Nothing found yet. Phone numbers, emails, links, dates, ₹ amounts, GSTIN, PAN, IFSC and PIN codes show up here.
      </ThemedText>
    );
  }
  const share = (entity: OcrEntity) => void Share.share({ message: entity.kind === 'amount' ? entity.value : shown(entity) });
  return (
    <View style={styles.wrap}>
      <ThemedText type="caption" themeColor="textSecondary">
        Found by pattern, so check them before you rely on one.
      </ThemedText>
      {ORDER.filter((kind) => entities.some((entity) => entity.kind === kind)).map((kind) => (
        <View key={kind} style={styles.group}>
          <ThemedText type="label" themeColor="textSecondary">
            {ENTITY_LABELS[kind]}
          </ThemedText>
          <View style={styles.chips}>
            {entities
              .filter((entity) => entity.kind === kind)
              .map((entity) => (
                <Pressable
                  key={`${entity.kind}-${entity.value}`}
                  accessibilityLabel={`${ENTITY_LABELS[kind]} ${shown(entity)}. ${hint(entity)}`}
                  onPress={() => (entity.href ? void Linking.openURL(entity.href).catch(() => share(entity)) : share(entity))}
                  onLongPress={() => share(entity)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.chip, entity.kind === 'gstin' && !entity.verified && styles.warn, pressed && styles.pressed]}>
                  <AppIcon name={ICONS[kind]} size={18} color={Colors.light.primaryInk} />
                  <View style={styles.text}>
                    <ThemedText style={styles.value} numberOfLines={2}>
                      {shown(entity)}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                      {hint(entity)}
                    </ThemedText>
                  </View>
                </Pressable>
              ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      gap: Spacing.three,
    },
    group: {
      gap: Spacing.two,
    },
    chips: {
      gap: 8,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 56,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
    },
    pressed: {
      opacity: 0.7,
    },
    warn: {
      borderColor: '#E0A100',
    },
    text: {
      flex: 1,
    },
    value: {
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      color: Colors.light.text,
    },
  })
);
