/**
 * Home's brand card (design "Printer Card"): a deep green card with the connected printer, its battery,
 * paper and cloud status. Swipe for the second card: cloud storage and Plus. Under it, the four big actions.
 */
import { type Href, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { PrinterPhoto } from '@/components/printer-photo';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { familyLabel, printerFamily } from '@/lib/printer/models';
import { batteryLabel, type PrinterStatus } from '@/lib/printer/use-printer';

export type CloudInfo = {
  /** Cloud is on and signed in. */
  on: boolean;
  /** "Synced 2 min ago", "This phone only"… */
  line: string;
  plus: boolean;
  /** Bytes used and the plan's quota, once the server has told us. */
  usedBytes: number | null;
  quotaBytes: number | null;
};

function percentOf(label: string | null) {
  if (!label?.endsWith('%')) return null;
  const n = Number.parseFloat(label);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}

function mb(bytes: number) {
  const v = bytes / (1024 * 1024);
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
}

function Ring({ value, size = 40 }: { value: number | null; size?: number }) {
  const r = (size - 5) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.22)" strokeWidth={4} fill="none" />
        {value !== null ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="#B6F5CF"
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${(c * value) / 100} ${c}`}
            rotation={-90}
            origin={`${size / 2}, ${size / 2}`}
          />
        ) : null}
      </Svg>
      <ThemedText style={styles.ringText}>{value !== null ? Math.round(value) : '–'}</ThemedText>
    </View>
  );
}

function Stat({ label, value, wide, children }: { label: string; value: string; wide?: boolean; children?: ReactNode }) {
  return (
    <View style={[styles.stat, wide && styles.statWide]}>
      {children}
      <View style={styles.statText}>
        <ThemedText style={styles.statLabel} numberOfLines={1}>
          {label}
        </ThemedText>
        <ThemedText style={styles.statValue} numberOfLines={1}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

function PrinterFace({ printer, cloud, width }: { printer: PrinterStatus; cloud: CloudInfo; width: number }) {
  const family = printerFamily(printer.model as never, printer.name);
  const name = familyLabel(family) ?? printer.name ?? 'Printer';
  const battery = batteryLabel(printer.info);
  const paper = printer.info?.paper?.trim();

  if (!printer.connected) {
    return (
      <AnimatedPressable accessibilityLabel="Connect your Seznik printer" onPress={() => router.push('/connect' as Href)} style={[styles.card, { width }]}>
        <View style={styles.cardTop}>
          <ThemedText style={styles.eyebrow}>My printer</ThemedText>
          <View style={[styles.pill, styles.pillOff]}>
            <View style={[styles.pillDot, styles.pillDotOff]} />
            <ThemedText style={styles.pillText}>Not connected</ThemedText>
          </View>
        </View>
        <ThemedText style={styles.cardTitle}>Connect your printer</ThemedText>
        <ThemedText style={styles.cardSub}>A4 Lite or A4 HD, over Bluetooth</ThemedText>
        <View style={styles.offPhotos}>
          {/* 40 = the card's side padding, 4 = the gap: both photos always fit, down to a 320 dp phone. */}
          <PrinterPhoto family="a4-lite" width={Math.min(136, Math.floor((width - 44) * 0.53))} height={70} style={styles.photoStage} />
          <PrinterPhoto family="a4-hd" width={Math.min(120, Math.floor((width - 44) * 0.47))} height={70} style={styles.photoStage} />
        </View>
        <View style={styles.connectBtn}>
          <AppIcon name="bluetooth" size={18} color={Colors.light.primaryDeep} />
          <ThemedText style={styles.connectText}>Connect</ThemedText>
        </View>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable accessibilityLabel={`${name} connected${battery ? `, battery ${battery}` : ''}. Open printer`} onPress={() => router.push('/connect' as Href)} style={[styles.card, { width }]}>
      <View style={styles.cardTop}>
        <ThemedText style={styles.eyebrow}>My printer</ThemedText>
        <View style={styles.pill}>
          <View style={styles.pillDot} />
          <ThemedText style={styles.pillText}>Connected</ThemedText>
        </View>
      </View>
      <ThemedText style={styles.cardTitle}>{name}</ThemedText>
      <View style={styles.btRow}>
        <AppIcon name="bluetooth" size={13} color="rgba(255,255,255,0.75)" />
        <ThemedText style={styles.cardSub} numberOfLines={1}>
          {printer.name ?? 'Seznik printer'}
        </ThemedText>
      </View>
      <View style={styles.photoWrap}>
        <PrinterPhoto family={family} width={Math.min(260, width - 60)} height={92} style={styles.photoStage} />
      </View>
      <View style={styles.stats}>
        {/* The ring needs room next to its label; without a percentage it would only squeeze the words. */}
        <Stat label="Battery" value={battery ?? 'Checking…'} wide>
          {percentOf(battery) !== null ? <Ring value={percentOf(battery)} size={36} /> : null}
        </Stat>
        <View style={styles.statDivider} />
        <Stat label="Paper" value={paper || 'Ready'} />
        <View style={styles.statDivider} />
        <Stat label="Cloud" value={cloud.on ? cloud.line.replace(/^Synced /, '') : 'Off'} />
      </View>
    </AnimatedPressable>
  );
}

function CloudFace({ cloud, width }: { cloud: CloudInfo; width: number }) {
  const used = cloud.usedBytes ?? 0;
  const quota = cloud.quotaBytes ?? 200 * 1024 * 1024;
  const share = cloud.usedBytes !== null && quota > 0 ? Math.min(1, used / quota) : 0;
  const target = cloud.on ? (cloud.plus ? '/account' : '/plus') : '/welcome';
  const button = cloud.on ? (cloud.plus ? 'Manage' : 'Get Plus') : 'Turn on Cloud';
  return (
    <AnimatedPressable accessibilityLabel={`Cloud. ${cloud.line}. ${button}`} onPress={() => router.push(target as Href)} style={[styles.card, styles.cloudCard, { width }]}>
      <View style={styles.cardTop}>
        <ThemedText style={styles.eyebrow}>Seznik Cloud</ThemedText>
        {cloud.plus ? (
          <View style={styles.plusTag}>
            <ThemedText style={styles.plusTagText}>Plus</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText style={styles.cardTitle}>{cloud.on ? 'Your pages, everywhere' : 'Keep pages safe'}</ThemedText>
      <ThemedText style={styles.cardSub}>{cloud.on ? cloud.line : 'Sync with the website and print from anywhere'}</ThemedText>
      <View style={styles.meterBlock}>
        <View style={styles.meterHead}>
          <ThemedText style={styles.meterBig}>{cloud.usedBytes !== null ? `${mb(used)} MB` : '—'}</ThemedText>
          {cloud.usedBytes !== null ? <ThemedText style={styles.meterSmall}>of {mb(quota)} MB</ThemedText> : null}
        </View>
        <View style={styles.meter}>
          <View style={[styles.meterFill, { width: `${Math.max(share * 100, cloud.usedBytes ? 2 : 0)}%` }]} />
        </View>
        <ThemedText style={styles.meterNote}>Documents, designs, photos and print history</ThemedText>
      </View>
      <View style={styles.cloudBtn}>
        <ThemedText style={styles.cloudBtnText}>{button}</ThemedText>
        <AppIcon name="arrow-forward" size={16} color={Colors.light.primaryDeep} />
      </View>
    </AnimatedPressable>
  );
}

export function PrinterCard({ printer, cloud }: { printer: PrinterStatus; cloud: CloudInfo }) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const onLayout = (event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width));
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / (width + 12));
    if (next !== page) setPage(next);
  };

  return (
    <View onLayout={onLayout}>
      {width ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={width + 12}
          decelerationRate="fast"
          disableIntervalMomentum
          onScroll={onScroll}
          scrollEventThrottle={32}
          contentContainerStyle={styles.pager}
          style={styles.pagerOuter}>
          <PrinterFace printer={printer} cloud={cloud} width={width} />
          <CloudFace cloud={cloud} width={width} />
        </ScrollView>
      ) : (
        <View style={styles.placeholder} />
      )}
      <View style={styles.dots} accessibilityElementsHidden>
        {[0, 1].map((i) => (
          <View key={i} style={[styles.dotPage, page === i && styles.dotPageOn]} />
        ))}
      </View>
    </View>
  );
}

export type HomeAction = { key: string; label: string; icon: AppIconName; onPress: () => void; primary?: boolean };

/** Four round actions under the card, like a banking app's Send / Request row. */
export function ActionRow({ actions }: { actions: HomeAction[] }) {
  return (
    <View style={styles.actions}>
      {actions.map((a) => (
        <AnimatedPressable key={a.key} accessibilityLabel={a.label} onPress={a.onPress} style={styles.action}>
          <View style={[styles.actionDisc, a.primary && styles.actionDiscPrimary]}>
            <AppIcon name={a.icon} size={26} color={a.primary ? '#FFFFFF' : Colors.light.text} accent={a.primary ? '#D9FBE6' : undefined} />
          </View>
          <ThemedText style={styles.actionLabel} numberOfLines={1}>
            {a.label}
          </ThemedText>
        </AnimatedPressable>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    pagerOuter: {
      marginHorizontal: -24,
    },
    pager: {
      gap: 12,
      paddingHorizontal: 24,
    },
    placeholder: {
      height: 300,
    },
    card: {
      borderRadius: 28,
      padding: 20,
      overflow: 'hidden',
      backgroundColor: '#0B7A3B',
      experimental_backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(120, 255, 180, 0.28), transparent 55%), linear-gradient(160deg, #13924A 0%, #0B7A3B 45%, #00652D 100%)',
      boxShadow: '0 18px 36px -18px rgba(0, 101, 45, 0.7)',
    },
    cloudCard: {
      backgroundColor: '#17231D',
      experimental_backgroundImage: 'radial-gradient(circle at 90% 0%, rgba(0, 180, 81, 0.35), transparent 55%), linear-gradient(160deg, #22332A 0%, #141B18 100%)',
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    eyebrow: {
      fontFamily: BrandFonts.semibold,
      fontSize: 11.5,
      lineHeight: 16,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.72)',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 28,
      paddingHorizontal: 11,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
    },
    pillOff: {
      backgroundColor: 'rgba(0,0,0,0.18)',
    },
    pillDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#7CF5B0',
    },
    pillDotOff: {
      backgroundColor: '#FFB7A4',
    },
    pillText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 12.5,
      lineHeight: 16,
      color: '#FFFFFF',
    },
    cardTitle: {
      marginTop: 6,
      fontFamily: BrandFonts.bold,
      fontSize: 26,
      lineHeight: 31,
      letterSpacing: -0.6,
      color: '#FFFFFF',
    },
    btRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    cardSub: {
      flexShrink: 1,
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: 'rgba(255,255,255,0.78)',
    },
    photoWrap: {
      alignItems: 'center',
      marginTop: 6,
      marginBottom: 10,
    },
    photoStage: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    offPhotos: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 4,
      marginVertical: 12,
      opacity: 0.95,
    },
    connectBtn: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: 8,
      height: 44,
      paddingHorizontal: 18,
      borderRadius: 999,
      backgroundColor: '#FFFFFF',
    },
    connectText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: Colors.light.primaryDeep,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 18,
      backgroundColor: 'rgba(0,0,0,0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.14)',
    },
    stat: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
    },
    statWide: {
      flex: 1.5,
    },
    statText: {
      flexShrink: 1,
    },
    statLabel: {
      fontFamily: BrandFonts.medium,
      fontSize: 11.5,
      lineHeight: 15,
      color: 'rgba(255,255,255,0.7)',
    },
    statValue: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13.5,
      lineHeight: 18,
      color: '#FFFFFF',
    },
    statDivider: {
      width: 1,
      height: 28,
      marginHorizontal: 8,
      backgroundColor: 'rgba(255,255,255,0.18)',
    },
    ringText: {
      fontFamily: BrandFonts.bold,
      fontSize: 11.5,
      lineHeight: 14,
      color: '#FFFFFF',
    },
    plusTag: {
      height: 24,
      paddingHorizontal: 10,
      borderRadius: 999,
      justifyContent: 'center',
      backgroundColor: '#00B451',
    },
    plusTagText: {
      fontFamily: BrandFonts.bold,
      fontSize: 12,
      lineHeight: 16,
      color: '#FFFFFF',
    },
    meterBlock: {
      marginTop: 18,
      gap: 8,
    },
    meterHead: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 6,
    },
    meterBig: {
      fontFamily: BrandFonts.bold,
      fontSize: 30,
      lineHeight: 36,
      letterSpacing: -0.6,
      color: '#FFFFFF',
    },
    meterSmall: {
      fontFamily: BrandFonts.medium,
      fontSize: 14,
      lineHeight: 18,
      color: 'rgba(255,255,255,0.7)',
    },
    meter: {
      height: 8,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.14)',
      overflow: 'hidden',
    },
    meterFill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: '#3BD67F',
    },
    meterNote: {
      fontFamily: BrandFonts.medium,
      fontSize: 12.5,
      lineHeight: 17,
      color: 'rgba(255,255,255,0.65)',
    },
    cloudBtn: {
      marginTop: 18,
      flexDirection: 'row',
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: 8,
      height: 44,
      paddingHorizontal: 18,
      borderRadius: 999,
      backgroundColor: '#FFFFFF',
    },
    cloudBtnText: {
      fontFamily: BrandFonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: Colors.light.primaryDeep,
    },
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
      marginTop: 12,
    },
    dotPage: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: Colors.light.borderStrong,
    },
    dotPageOn: {
      width: 22,
      backgroundColor: Colors.light.primary,
    },
    actions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    action: {
      alignItems: 'center',
      gap: 8,
      flex: 1,
      maxWidth: 88,
    },
    actionDisc: {
      width: 62,
      height: 62,
      borderRadius: 31,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      boxShadow: '0 6px 16px -10px rgba(0, 84, 38, 0.35)',
    },
    actionDiscPrimary: {
      backgroundColor: Colors.light.primary,
      borderColor: Colors.light.primary,
      boxShadow: '0 10px 22px -10px rgba(0, 150, 70, 0.75)',
    },
    actionLabel: {
      fontFamily: BrandFonts.semibold,
      fontSize: 13.5,
      lineHeight: 18,
      color: Colors.light.text,
    },
  })
);
