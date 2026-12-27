import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Screen } from '@/components/screen';
import { SectionTemplates } from '@/components/section-templates';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';

type Tool = { icon: AppIconName; title: string; hint: string; href: string };

const TOOLS: Tool[] = [
  { icon: 'pricetags', title: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', href: '/shop/price-tags' },
  { icon: 'megaphone', title: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', href: '/shop/signs?mode=offer' },
  { icon: 'storefront', title: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', href: '/shop/signs' },
  { icon: 'qr-code', title: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', href: '/shop/upi' },
];

export default function ShopKitScreen() {
  return (
    <Screen
      title="Shop kit"
      eyebrow="For your counter"
      subtitle="Price tags, signs, offers and a UPI QR, printed in a minute."
      tabBar={false}
      backdrop="quiet">
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        {TOOLS.map((tool) => (
          <ToolTile key={tool.title} tool={tool} />
        ))}
      </Animated.View>

      <AnimatedPressable onPress={() => router.push('/bills' as Href)} style={styles.hint}>
        <View style={styles.hintIcon}>
          <AppIcon name="receipt" size={24} color={Colors.light.primaryInk} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="smallBold">Need a bill?</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            The GST bill book makes tax invoices with your UPI QR. Items you save there show up in price tags.
          </ThemedText>
        </View>
        <AppIcon name="chevron-forward" size={20} color={Colors.light.textSecondary} />
      </AnimatedPressable>
      <SectionTemplates categories={['Shop & offers']} title="Offer & menu templates" />
    </Screen>
  );
}

function ToolTile({ tool }: { tool: Tool }) {
  return (
    <AnimatedPressable onPress={() => router.push(tool.href as Href)} style={styles.tile} accessibilityLabel={`${tool.title}. ${tool.hint}`}>
      <View style={styles.tileIcon}>
        <AppIcon name={tool.icon} size={28} color={Colors.light.text} />
      </View>
      <View style={styles.flex}>
        <ThemedText type="subheading">{tool.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {tool.hint}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={20} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.two,
  },
  tile: {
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
  tileIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: Glass.fill,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  hintIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
);
