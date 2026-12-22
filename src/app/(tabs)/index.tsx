import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { type Href, router, useFocusEffect } from 'expo-router';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { SeznikWordmark } from '@/components/brand-logo';
import { FadeIn } from '@/components/fade-in';
import { FileMark } from '@/components/file-mark';
import { GlassCard } from '@/components/glass-card';
import { PrinterPill } from '@/components/printer-pill';
import { Screen } from '@/components/screen';
import { SectionGrid, type SectionItem, type SectionTone } from '@/components/section-grid';
import { StoreShelf } from '@/components/store-shelf';
import { ThemeToggleButton } from '@/components/theme-ripple';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { getTattooCatalog } from '@/constants/tattoos/catalog';
import { Colors, Spacing, themedStyles, byScheme } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { kindLabel } from '@/lib/printables/kind';
import { useQuickActions } from '@/lib/quick-actions';
import { loadRecents, recentHtml, type RecentItem } from '@/lib/storage/recents';
import { UseCaseStrip } from '@/components/use-case-strip';

export default function HomeScreen() {
  const [recents, setRecents] = useState<RecentItem[]>([]);
  const { actions } = useQuickActions();
  // One design from each style, so the row shows the range of the library.
  const featured = useMemo(() => {
    const seen = new Set<string>();
    return getTattooCatalog().filter((item) => !seen.has(item.category) && seen.add(item.category));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadRecents().then(setRecents);
    }, [])
  );

  const byKey = Object.fromEntries(actions.map((action) => [action.key, action]));
  const sections = homeSections(byKey);

  return (
    <Screen backdrop="home">
      <View style={styles.top}>
        <SeznikWordmark height={20} />
        <View style={styles.topRight}>
          <ThemeToggleButton />
          <PrinterPill />
        </View>
      </View>

      <FadeIn delay={30} style={styles.greeting}>
        <ThemedText type="label" themeColor="primaryDark">
          Here for you.
        </ThemedText>
        <ThemedText type="display">What are we printing today?</ThemedText>
      </FadeIn>

      <FadeIn delay={70}>
        <GlassCard tint="green" radius={28} style={styles.hero}>
          <View style={styles.heroCopy}>
            <ThemedText type="subheading" style={styles.onGreen}>
              Print anything on A4
            </ThemedText>
            <ThemedText type="small" style={styles.onGreenSoft}>
              No ink, ever. Pick a file and we handle the rest.
            </ThemedText>
          </View>
          <View style={styles.heroArt}>
            <AppIcon name="print" size={64} color={Colors.light.white} accent="#D9FBE6" />
          </View>
          <View style={styles.heroActions}>
            <HeroButton label="PDF & Docs" icon="document-text" onPress={byKey.document.run} />
            <HeroButton label="Photo" icon="image" onPress={byKey.photo.run} />
          </View>
        </GlassCard>
      </FadeIn>

      <FadeIn delay={90}>
        <AnimatedPressable accessibilityLabel="Use with your AI. Ask Claude or ChatGPT to make your notice, letter or worksheet, ready to print." onPress={() => router.push('/ai' as Href)}>
          <GlassCard tint="mint" radius={24} style={styles.assistant}>
            <View style={styles.assistantIcon}>
              <AppIcon name="sparkles" size={24} color={Colors.light.primaryInk} selected />
            </View>
            <View style={styles.flex}>
              <View style={styles.assistantTitle}>
                <ThemedText type="smallBold">Use with your AI</ThemedText>
                <View style={styles.assistantTag}>
                  <ThemedText type="caption" style={styles.assistantTagText}>
                    New
                  </ThemedText>
                </View>
              </View>
              <ThemedText type="caption" themeColor="textSecondary">
                Ask Claude or ChatGPT for a notice, letter or worksheet. It appears here, ready to print.
              </ThemedText>
            </View>
            <AppIcon name="chevron-forward" size={20} color={Colors.light.text} />
          </GlassCard>
        </AnimatedPressable>
      </FadeIn>

      {sections.slice(0, 2).map((section, index) => (
        <SectionGrid key={section.title} {...section} delay={110 + index * 50} />
      ))}

      <StoreShelf delay={190} />

      <FadeIn delay={200}>
        <GlassCard tint="peach" radius={28} style={styles.studio}>
          <View style={styles.studioHead}>
            <View style={styles.studioCopy}>
              <ThemedText type="label" style={styles.studioEyebrow}>
                Tattoo studio
              </ThemedText>
              <ThemedText type="subheading">Stencils at true size</ThemedText>
              <ThemedText type="small" themeColor="neutral">
                Pro flash library, photo to stencil, and temporary tattoos.
              </ThemedText>
            </View>
            <AnimatedPressable onPress={() => router.push('/tattoos' as Href)} style={styles.studioOpen}>
              <AppIcon name="arrow-forward" size={20} color={Colors.light.text} />
            </AnimatedPressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.studioRow}>
            {featured.map((item, index) => (
              <FadeIn key={item.id} delay={240 + index * 40}>
                <AnimatedPressable onPress={() => router.push(`/tattoo/${item.id}` as Href)} style={styles.studioTile}>
                  <TattooArt design={item} size={64} />
                  <ThemedText type="caption" numberOfLines={1} style={styles.center}>
                    {item.name}
                  </ThemedText>
                </AnimatedPressable>
              </FadeIn>
            ))}
          </ScrollView>
        </GlassCard>
      </FadeIn>

      {sections.slice(2).map((section, index) => (
        <SectionGrid key={section.title} {...section} delay={240 + index * 50} />
      ))}

      <UseCaseStrip delay={300} />

      <SectionTitle title="Recent" action={recents.length ? 'Jobs' : undefined} onAction={() => router.push('/jobs' as Href)} />
      {recents.length === 0 ? (
        <GlassCard radius={22} style={styles.emptyRecent}>
          <AppIcon name="time" size={26} color={Colors.light.text} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            Nothing printed yet. Files stay on this phone.
          </ThemedText>
        </GlassCard>
      ) : (
        recents.slice(0, 5).map((item, index) => (
          <FadeIn key={item.id} delay={index * 40}>
            <AnimatedPressable
              onPress={() =>
                void recentHtml(item).then((html) =>
                  openPreview(
                    {
                      title: item.title,
                      kind: item.kind,
                      html,
                      uri: item.uri,
                      mimeType: item.mimeType,
                      mirroredDefault: item.kind === 'tattoo',
                    },
                    false
                  )
                )
              }>
              <GlassCard radius={20} style={styles.recent}>
                <FileMark kind={item.kind} mimeType={item.mimeType} title={item.title} size={22} />
                <View style={styles.flex}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {item.title}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {kindLabel(item.kind)} · {timeAgo(item.at)}
                  </ThemedText>
                </View>
                <AppIcon name="print" size={20} color={Colors.light.textSecondary} />
              </GlassCard>
            </AnimatedPressable>
          </FadeIn>
        ))
      )}
    </Screen>
  );
}

const go = (path: string) => () => router.push(path as Href);

type Section = { title: string; caption: string; tone: SectionTone; items: SectionItem[] };

/** Home is grouped by what people are doing; each group is a row or two of small round icons. */
function homeSections(byKey: Record<string, { run: () => void }>): Section[] {
  return [
    {
      title: 'Print & scan',
      caption: 'Files, links, photos',
      tone: 'mint',
      items: [
        { key: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp', onPress: go('/share') },
        { key: 'scan', label: 'Scan & sign', icon: 'scan', onPress: go('/scan') },
        { key: 'extract', label: 'Extract text', icon: 'text', onPress: go('/extract') },
        { key: 'web', label: 'Webpage', icon: 'globe', onPress: go('/browser') },
        { key: 'canvas', label: 'Canvas', icon: 'color-palette', onPress: go('/canvas'), tag: 'New' },
        { key: 'poster', label: 'Big poster', icon: 'expand', onPress: go('/poster') },
        { key: 'collage', label: 'Collage', icon: 'albums', onPress: go('/collage') },
        { key: 'label', label: 'Labels', icon: 'pricetag', onPress: go('/labels') },
        { key: 'text', label: 'Notes & QR', icon: 'qr-code', onPress: go('/create') },
      ],
    },
    {
      title: 'PDF & Convert',
      caption: 'Edit PDFs, Word and photos to PDF',
      tone: 'sky',
      items: [
        { key: 'pdf-edit', label: 'Edit & sign PDF', icon: 'create', onPress: go('/pdf-tools/edit'), tag: 'New' },
        { key: 'pdf-word', label: 'Word to PDF', icon: 'document-text', onPress: go('/pdf-tools/word'), tag: 'New' },
        { key: 'pdf-images', label: 'Images to PDF', icon: 'images', onPress: go('/pdf-tools/images'), tag: 'New' },
        { key: 'pdf-merge', label: 'Merge PDFs', icon: 'copy', onPress: go('/pdf-tools/merge') },
        { key: 'pdf-all', label: 'All PDF tools', icon: 'apps', onPress: go('/pdf-tools') },
      ],
    },
    {
      title: 'Business',
      caption: 'Bills, shop, office',
      tone: 'peach',
      items: [
        { key: 'bills', label: 'GST bills', icon: 'receipt', onPress: go('/bills') },
        { key: 'assistant', label: 'Use with your AI', icon: 'sparkles', onPress: go('/ai'), tag: 'New' },
        { key: 'shop', label: 'Shop kit', icon: 'storefront', onPress: go('/shop') },
        { key: 'office', label: 'Office forms', icon: 'briefcase', onPress: go('/office'), tag: 'New' },
        { key: 'card', label: 'Visiting card', icon: 'card', onPress: go('/office/visiting-card'), tag: 'New' },
        { key: 'rent', label: 'Rent receipt', icon: 'home', onPress: go('/office/rent-receipt') },
        { key: 'salary', label: 'Salary slip', icon: 'wallet', onPress: go('/office/salary-slip') },
        { key: 'map', label: 'Site plans', icon: 'map', onPress: go('/construction') },
        { key: 'templates', label: 'Templates', icon: 'grid', onPress: go('/templates') },
      ],
    },
    {
      title: 'Personal',
      caption: 'Life’s paperwork',
      tone: 'lilac',
      items: [
        { key: 'biodata', label: 'Marriage biodata', icon: 'heart', onPress: go('/biodata'), tag: 'New' },
        { key: 'resume', label: 'Resume', icon: 'person', onPress: go('/resume'), tag: 'New' },
        { key: 'cards', label: 'Cards & invites', icon: 'mail-open', onPress: go('/cards'), tag: 'New' },
        { key: 'id', label: 'ID & passport', icon: 'id-card', onPress: go('/id-photos') },
      ],
    },
    {
      title: 'Agreements & letters',
      caption: 'Legal formats, ready to sign',
      tone: 'sun',
      items: [
        { key: 'rent-agreement', label: 'Rent agreement', icon: 'key', onPress: go('/agreements/rent-agreement'), tag: 'New' },
        { key: 'affidavit', label: 'Affidavit', icon: 'document-lock', onPress: go('/agreements/general-affidavit'), tag: 'New' },
        { key: 'noc', label: 'NOC', icon: 'checkmark-done', onPress: go('/agreements/noc-landlord') },
        { key: 'vehicle', label: 'Vehicle sale', icon: 'car', onPress: go('/agreements/vehicle-sale') },
        { key: 'loan', label: 'Loan / pro-note', icon: 'cash', onPress: go('/agreements/loan-agreement') },
        { key: 'receipt', label: 'Money receipt', icon: 'wallet', onPress: go('/agreements/money-receipt') },
        { key: 'leave', label: 'Leave letter', icon: 'mail', onPress: go('/agreements/leave-application') },
        { key: 'all-agreements', label: 'All formats', icon: 'albums', onPress: go('/agreements') },
      ],
    },
    {
      title: 'Kids',
      caption: 'Play and learn',
      tone: 'rose',
      items: [
        { key: 'kids', label: 'Kids corner', icon: 'happy', onPress: go('/kids'), tag: 'New' },
        { key: 'trace', label: 'Tracing', icon: 'pencil', onPress: go('/kids/abc-tracing'), tag: 'New' },
        { key: 'maze', label: 'Mazes', icon: 'navigate', onPress: go('/kids/maze'), tag: 'New' },
        { key: 'wordsearch', label: 'Word search', icon: 'search', onPress: go('/kids/word-search'), tag: 'New' },
        { key: 'colour', label: 'Colouring', icon: 'color-palette', onPress: go('/kids/colouring') },
        { key: 'stickers', label: 'Stickers', icon: 'star', onPress: go('/kids/stickers') },
        { key: 'party', label: 'Party kit', icon: 'gift', onPress: go('/kids/party-kit'), tag: 'New' },
        { key: 'chores', label: 'Reward chart', icon: 'trophy', onPress: go('/kids/chores'), tag: 'New' },
      ],
    },
    {
      title: 'Study',
      caption: 'School, exams, notes',
      tone: 'sky',
      items: [
        { key: 'study', label: 'Study hub', icon: 'school', onPress: go('/study'), tag: 'New' },
        { key: 'maths', label: 'Maths sheets', icon: 'calculator', onPress: go('/study/maths'), tag: 'New' },
        { key: 'paper', label: 'Ruled & graph', icon: 'reader', onPress: go('/paper') },
        { key: 'qpaper', label: 'Question paper', icon: 'help-circle', onPress: go('/study/question-paper'), tag: 'New' },
        { key: 'omr', label: 'OMR sheet', icon: 'radio-button-on', onPress: go('/study/omr'), tag: 'New' },
        { key: 'timetable', label: 'Timetable', icon: 'time', onPress: go('/study/timetable'), tag: 'New' },
        { key: 'flash', label: 'Flashcards', icon: 'copy', onPress: go('/study/flashcards'), tag: 'New' },
        { key: 'periodic', label: 'Periodic table', icon: 'nuclear', onPress: go('/study/periodic'), tag: 'New' },
      ],
    },
    {
      title: 'Fun & certificates',
      caption: 'Awards and tattoos',
      tone: 'sun',
      items: [
        { key: 'cert', label: 'Certificate', icon: 'ribbon', onPress: go('/office/certificate') },
        { key: 'kcert', label: 'Kids award', icon: 'medal', onPress: go('/kids/kids-certificate'), tag: 'New' },
        { key: 'tattoo', label: 'Fun tattoos', icon: 'sparkles', onPress: go('/tattoos') },
        { key: 'document', label: 'Homework PDF', icon: 'document-text', onPress: () => byKey.document?.run() },
      ],
    },
  ];
}

function HeroButton({ label, icon, onPress }: { label: string; icon: 'document-text' | 'image'; onPress: () => void }) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.heroButton}>
      <AppIcon name={icon} size={22} color={Colors.light.primaryDeep} accent={Colors.light.primary} />
      <ThemedText type="smallBold" style={styles.heroButtonLabel}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <ThemedText type="subheading">{title}</ThemedText>
      {action ? (
        <AnimatedPressable onPress={() => onAction?.()}>
          <ThemedText type="smallBold" themeColor="primaryDark">
            {action}
          </ThemedText>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

function timeAgo(at: number) {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

const styles = themedStyles(() =>
  StyleSheet.create({
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingTop: 4,
  },
  greeting: {
    gap: 6,
    marginTop: 4,
  },
  hero: {
    padding: Spacing.four,
    gap: Spacing.three,
    overflow: 'hidden',
  },
  heroCopy: {
    gap: 6,
    paddingRight: 86,
  },
  heroArt: {
    position: 'absolute',
    right: 18,
    top: 18,
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onGreen: {
    color: Colors.light.white,
  },
  onGreenSoft: {
    color: 'rgba(255,255,255,0.92)',
  },
  heroActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  heroButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroButtonLabel: {
    color: '#005426',
  },
  assistant: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  assistantIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: byScheme('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.08)'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  assistantTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assistantTag: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: Colors.light.primaryInk,
  },
  assistantTagText: {
    color: Colors.light.onPrimary,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  studio: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  studioHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  studioCopy: {
    flex: 1,
    gap: 4,
  },
  studioEyebrow: {
    color: byScheme('#9A3F24', '#FFA88F'),
  },
  studioOpen: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: byScheme('rgba(255,255,255,0.85)', 'rgba(255,255,255,0.1)'),
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioRow: {
    gap: 10,
    paddingRight: 4,
  },
  studioTile: {
    width: 92,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 18,
    backgroundColor: byScheme('rgba(255,255,255,0.82)', 'rgba(255,255,255,0.08)'),
    alignItems: 'center',
    gap: 4,
  },
  center: {
    textAlign: 'center',
  },
  recent: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  emptyRecent: {
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
})
);
