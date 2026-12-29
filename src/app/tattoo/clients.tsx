import { type Href, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FormField, NumberField } from '@/components/form';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Ink, InkChip, InkHero } from '@/components/tattoo/ink';
import { ThemedText } from '@/components/themed-text';
import { cardBleed } from '@/constants/layout';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { confirm, showError, toast } from '@/lib/dialog';
import { PLACEMENTS } from '@/lib/tattoos/placements';
import {
  clientHistory,
  formatDate,
  newSession,
  removeSession,
  rupees,
  sessionSize,
  upsertSession,
  type StudioProfile,
  type TattooSession,
} from '@/lib/tattoos/studio';
import { useStudioData } from '@/lib/tattoos/studio-store';

const STATUS: { value: TattooSession['status']; label: string }[] = [
  { value: 'booked', label: 'Booked' },
  { value: 'done', label: 'Done' },
  { value: 'touch-up', label: 'Touch-up' },
];

const num = (value: string) => {
  const n = Number.parseFloat(value.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Clients & sessions: one record per session (client, design, placement, size, date, price, notes), saved on
 * the phone and synced with the website. Each record prints its consent form, appointment card and estimate.
 */
export default function ClientsScreen() {
  const params = useLocalSearchParams<{ design?: string; name?: string; cm?: string }>();
  const { data, update } = useStudioData();
  const [query, setQuery] = useState('');
  // Opened from a design's "Book session": start a new record with it filled in.
  const [editing, setEditing] = useState<TattooSession | null>(() =>
    params.name ? newSession({ designId: params.design, designName: params.name, widthCm: num(params.cm ?? '') }) : null
  );
  const [studio, setStudio] = useState<StudioProfile | null>(null);
  /** What the open form started from, to tell whether something typed would be lost. */
  const [opened, setOpened] = useState('');

  function edit(session: TattooSession) {
    setEditing(session);
    setOpened(JSON.stringify(session));
  }

  function editStudio() {
    setStudio(data.studio);
    setOpened(JSON.stringify(data.studio));
  }

  function closeForm() {
    const form = studio ?? editing;
    const close = () => {
      setEditing(null);
      setStudio(null);
    };
    if (!form || JSON.stringify(form) === opened) {
      close();
      return;
    }
    void confirm({ title: 'Discard your changes?', message: 'What you typed is not saved yet.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', tone: 'danger' }).then((yes) => {
      if (yes) close();
    });
  }

  // Both forms are part of this screen: Back closes the form (asking first) instead of leaving with the typing lost.
  usePreventRemove(Boolean(editing || studio), closeForm);

  const words = query.trim().toLowerCase();
  const visible = data.items.filter(
    (item) => !words || `${item.client} ${item.phone} ${item.designName} ${item.placement} ${item.notes}`.toLowerCase().includes(words)
  );
  const upcoming = data.items.filter((item) => item.status === 'booked').length;

  function set<K extends keyof TattooSession>(key: K, value: TattooSession[K]) {
    setEditing((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!editing) return;
    if (!editing.client.trim()) {
      toast({ message: 'Add the client’s name first', tone: 'warning' });
      return;
    }
    try {
      await update((current) => upsertSession(current, editing));
      setEditing(null);
      toast({ message: 'Session saved', tone: 'success' });
    } catch (error) {
      showError('Could not save the session', error, 'Try again.');
    }
  }

  async function remove(session: TattooSession) {
    const yes = await confirm({ title: 'Delete this session?', message: `${session.client} · ${formatDate(session.date)}`, confirmLabel: 'Delete', tone: 'danger' });
    if (!yes) return;
    try {
      await update((current) => removeSession(current, session.id));
      setEditing(null);
    } catch (error) {
      showError('Could not delete the session', error, 'Try again.');
    }
  }

  async function saveStudio() {
    if (!studio) return;
    try {
      await update((current) => ({ ...current, studio }));
      setStudio(null);
      toast({ message: 'Studio details saved', tone: 'success' });
    } catch (error) {
      showError('Could not save the studio details', error, 'Try again.');
    }
  }

  async function papers(session: TattooSession, doc: 'consent' | 'appointment' | 'estimate') {
    // The papers read the saved record: save what is on screen first, so the print matches it.
    try {
      await update((current) => upsertSession(current, session));
      setOpened(JSON.stringify(session));
    } catch (error) {
      showError('Could not save the session', error, 'Try again.');
      return;
    }
    router.push(`/tattoo/papers?session=${session.id}&doc=${doc}` as Href);
  }

  if (studio) {
    return (
      <Screen title="Studio details" eyebrow="Tattoo studio" tabBar={false} backdrop="flat" footer={<PrimaryButton label="Save studio" icon="checkmark-circle" onPress={() => void saveStudio()} />}>
        <ThemedText type="small" themeColor="textSecondary">
          Printed at the top of consent forms, aftercare cards, appointment cards and estimates.
        </ThemedText>
        <View style={controlStyles.card}>
          <FormField label="Studio name" value={studio.name} onChangeText={(name) => setStudio({ ...studio, name })} kind="name" />
          <FormField label="Artist" value={studio.artist} onChangeText={(artist) => setStudio({ ...studio, artist })} kind="name" />
          <FormField label="Phone" value={studio.phone} onChangeText={(phone) => setStudio({ ...studio, phone })} kind="phone" />
          <FormField label="Address" value={studio.address} onChangeText={(address) => setStudio({ ...studio, address })} kind="multiline" />
          <NumberField
            label="Hourly rate (₹)"
            value={studio.hourlyRate}
            onChange={(hourlyRate) => setStudio({ ...studio, hourlyRate })}
            kind="currency"
            hint="Fills in estimates"
          />
        </View>
      </Screen>
    );
  }

  if (editing) {
    const history = clientHistory(data, editing).filter((item) => item.id !== editing.id);
    const exists = data.items.some((item) => item.id === editing.id);
    return (
      <Screen
        title={exists ? editing.client || 'Session' : 'New session'}
        eyebrow="Client record"
        tabBar={false}
        backdrop="flat"
        footer={
          <View style={styles.footer}>
            <PrimaryButton label="Cancel" compact variant="ghost" onPress={closeForm} style={styles.cancel} />
            <PrimaryButton label="Save session" compact icon="checkmark-circle" onPress={() => void save()} style={styles.flex} />
          </View>
        }>
        <View style={controlStyles.card}>
          <FormField label="Client name" value={editing.client} onChangeText={(value) => set('client', value)} kind="name" required />
          <FormField label="Phone" value={editing.phone} onChangeText={(value) => set('phone', value)} kind="phone" />
          <View style={styles.row}>
            <FormField label="Date" value={editing.date} onChangeText={(value) => set('date', value)} placeholder="2026-12-24" hint="Year-month-day" style={styles.flex} />
            <FormField label="Time" value={editing.time} onChangeText={(value) => set('time', value)} placeholder="16:30" style={styles.flex} />
          </View>
          <SettingGroup title="Status">
            <Segmented options={STATUS} value={editing.status} onChange={(value) => set('status', value)} />
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <FormField label="Design" value={editing.designName} onChangeText={(value) => set('designName', value)} placeholder="Rose with script, client's own sketch…" />
          <SettingGroup title="Placement">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={cardBleed.row} contentContainerStyle={styles.chips}>
              {PLACEMENTS.map((item) => (
                <InkChip
                  key={item.id}
                  label={item.label}
                  selected={editing.placement === item.label}
                  onPress={() => setEditing({ ...editing, placement: item.label, widthCm: editing.widthCm || item.cm })}
                />
              ))}
            </ScrollView>
          </SettingGroup>
          <View style={styles.row}>
            <NumberField label="Width (cm)" value={editing.widthCm} onChange={(value) => set('widthCm', value)} style={styles.flex} />
            <NumberField label="Height (cm)" value={editing.heightCm} onChange={(value) => set('heightCm', value)} style={styles.flex} />
          </View>
          <View style={styles.row}>
            <NumberField label="Price (₹)" value={editing.price} onChange={(value) => set('price', value)} kind="currency" style={styles.flex} />
            <NumberField label="Deposit (₹)" value={editing.deposit} onChange={(value) => set('deposit', value)} kind="currency" style={styles.flex} />
          </View>
          <ToggleRow title="Consent form signed" hint="Tick once the signed form is in your file" icon="document-text" value={editing.consentSigned} onChange={(value) => set('consentSigned', value)} />
          <FormField label="Notes" value={editing.notes} onChangeText={(value) => set('notes', value)} kind="multiline" placeholder="Needle, ink, skin reaction, touch-up date…" />
        </View>

        {exists ? (
          <View style={controlStyles.card}>
            <ThemedText type="subheading">Print for this session</ThemedText>
            <View style={styles.paperRow}>
              <PaperButton icon="create" label="Consent" onPress={() => void papers(editing, 'consent')} />
              <PaperButton icon="calendar" label="Appointment" onPress={() => void papers(editing, 'appointment')} />
              <PaperButton icon="calculator" label="Estimate" onPress={() => void papers(editing, 'estimate')} />
            </View>
            <PrimaryButton label="Delete session" icon="trash" variant="danger" onPress={() => void remove(editing)} />
          </View>
        ) : null}

        {history.length ? (
          <View style={controlStyles.card}>
            <ThemedText type="subheading">Earlier sessions</ThemedText>
            {history.map((item) => (
              <ThemedText key={item.id} type="small" themeColor="textSecondary">
                {formatDate(item.date)} · {item.designName || 'Tattoo'}
                {item.placement ? ` · ${item.placement}` : ''}
                {item.widthCm ? ` · ${sessionSize(item)}` : ''}
              </ThemedText>
            ))}
          </View>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen
      title="Clients & sessions"
      eyebrow="Tattoo studio"
      tabBar={false}
      backdrop="flat"
      footer={<PrimaryButton label="New session" icon="add-circle" onPress={() => edit(newSession())} />}>
      <InkHero
        eyebrow="Your book"
        title={`${data.items.length} ${data.items.length === 1 ? 'session' : 'sessions'}`}
        body={`${upcoming} booked · saved with your work.`}
        right={
          <AnimatedPressable accessibilityLabel="Studio details" onPress={editStudio} style={styles.studioButton}>
            <AppIcon name="storefront" size={22} color={Ink.purple} />
            <ThemedText type="caption" style={{ color: Ink.text }}>
              Studio
            </ThemedText>
          </AnimatedPressable>
        }
      />

      <View style={styles.search}>
        <AppIcon name="search" size={20} color={Colors.light.text} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, phone, design…"
          placeholderTextColor={Colors.light.textSecondary}
          accessibilityLabel="Search sessions"
          style={styles.searchInput}
        />
      </View>

      {visible.length === 0 ? (
        <EmptyState
          icon="people"
          title={data.items.length ? 'No match' : 'No sessions yet'}
          message={data.items.length ? 'Try another word.' : 'Add a session to keep the design, placement, size and notes for each client.'}
        />
      ) : (
        visible.map((item, index) => (
          <Animated.View key={item.id} entering={index < 8 ? FadeInDown.delay(index * 40).duration(220) : FadeIn} layout={LinearTransition.duration(200)}>
            <AnimatedPressable accessibilityLabel={`${item.client}, ${formatDate(item.date)}`} onPress={() => edit(item)} style={styles.session}>
              <View style={[styles.statusDot, item.status === 'done' ? styles.done : item.status === 'touch-up' ? styles.touch : styles.booked]} />
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {item.client || 'Client'}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {formatDate(item.date)}
                  {item.time ? ` · ${item.time}` : ''} · {item.designName || 'Tattoo'}
                  {item.placement ? ` · ${item.placement}` : ''}
                  {item.widthCm ? ` · ${sessionSize(item)}` : ''}
                </ThemedText>
              </View>
              {item.price ? <ThemedText type="smallBold">{rupees(item.price)}</ThemedText> : null}
              {item.consentSigned ? <AppIcon name="checkmark-circle" size={18} color={Colors.light.primaryInk} /> : null}
            </AnimatedPressable>
          </Animated.View>
        ))
      )}
    </Screen>
  );
}

function PaperButton({ icon, label, onPress }: { icon: 'create' | 'calendar' | 'calculator'; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={`Print ${label.toLowerCase()}`} onPress={onPress} style={styles.paperButton}>
      <AppIcon name={icon} size={22} color={Colors.light.primaryInk} />
      <ThemedText type="caption">{label}</ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', gap: Spacing.two },
    chips: { gap: 8, ...cardBleed.content },
    footer: { flexDirection: 'row', gap: Spacing.two },
    cancel: { minWidth: 100 },
    studioButton: {
      width: 64,
      height: 64,
      borderRadius: 18,
      backgroundColor: Ink.raised,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    search: {
      minHeight: 52,
      borderRadius: 18,
      paddingHorizontal: Spacing.three,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    searchInput: { flex: 1, minHeight: 52, color: Colors.light.text, fontSize: 16 },
    session: {
      minHeight: 64,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      paddingHorizontal: Spacing.three,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    booked: { backgroundColor: Ink.purple },
    done: { backgroundColor: Colors.light.primary },
    touch: { backgroundColor: Ink.red },
    paperRow: { flexDirection: 'row', gap: Spacing.two },
    paperButton: {
      flex: 1,
      minHeight: 72,
      borderRadius: 16,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
  })
);
