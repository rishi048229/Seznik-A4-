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

const GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: 'Money & staff',
    tools: [
      { icon: 'home', title: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', href: '/office/rent-receipt' },
      { icon: 'wallet', title: 'Salary slip', hint: 'Earnings, deductions and net pay in words', href: '/office/salary-slip' },
      { icon: 'document-text', title: 'Quotation / estimate', hint: 'Uses your bill book items and business details', href: '/bills/edit?type=estimate' },
    ],
  },
  {
    title: 'Print and hand out',
    tools: [
      { icon: 'ribbon', title: 'Certificate', hint: 'Appreciation, participation, completion', href: '/office/certificate' },
      { icon: 'card', title: 'Visiting cards', hint: '10 cards on one A4, with crop marks and UPI QR', href: '/office/visiting-card' },
    ],
  },
  {
    title: 'For you',
    tools: [
      { icon: 'person', title: 'Resume', hint: 'One clean page, six designs', href: '/resume' },
      { icon: 'heart', title: 'Marriage biodata', hint: 'English, Hindi or both, with photo', href: '/biodata' },
    ],
  },
];

export default function OfficeFormsScreen() {
  return (
    <Screen title="Office forms" eyebrow="Work" subtitle="Everyday office paperwork, filled in on your phone and printed in black and white." tabBar={false}>
      {GROUPS.map((group, index) => (
        <Animated.View key={group.title} entering={FadeIn.duration(Motion.enterMs).delay(index * 60)} style={styles.group}>
          <ThemedText type="label" themeColor="textSecondary">
            {group.title}
          </ThemedText>
          {group.tools.map((tool) => (
            <ToolTile key={tool.title} tool={tool} />
          ))}
        </Animated.View>
      ))}
      <SectionTemplates categories={['Certificates', 'Letterheads & office', 'Forms & registers', 'Notices & orders']} title="Office templates" />
    </Screen>
  );
}

function ToolTile({ tool }: { tool: Tool }) {
  return (
    <AnimatedPressable onPress={() => router.push(tool.href as Href)} style={styles.tile} accessibilityLabel={`${tool.title}. ${tool.hint}`}>
      <View style={styles.tileIcon}>
        <AppIcon name={tool.icon} size={26} color={Colors.light.text} />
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
  group: { gap: Spacing.two },
  tile: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
})
);
