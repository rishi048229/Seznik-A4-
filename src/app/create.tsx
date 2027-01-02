import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Alert, choose } from '@/lib/dialog';
import { Chip } from '@/components/chip';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { escapeHtml, madeHere, wrapPrintHtml } from '@/lib/documents/html';
import { openPreview } from '@/lib/open-preview';
import { barcodeSvg, qrSvg } from '@/lib/printables/codes';

type Tool = 'text' | 'sticker' | 'barcode' | 'qr' | 'date';
type CanvasItem = { id: string; type: Tool; value: string };

/** What still scans: a QR any phone reads, and a barcode that fits the page width. */
const MAX_LENGTH: Record<Tool, number> = { text: 2000, sticker: 8, barcode: 24, qr: 500, date: 80 };

const STICKERS = ['⭐', '❤️', '🔥', '✨', '🦋', '🌸', '⚡', '💎', '😊', '🎯'];

export default function CreateScreen() {
  const [items, setItems] = useState<CanvasItem[]>([]);
  const [tool, setTool] = useState<Tool>('text');
  const [draft, setDraft] = useState('');

  function add(value: string) {
    const next = value.trim().slice(0, MAX_LENGTH[tool]);
    if (!next) return;
    if (tool === 'barcode' && !/^[\x20-\x7e]+$/.test(next)) {
      Alert.alert('Not for a barcode', 'A barcode holds English letters, numbers and signs only. Use a QR code for anything else.');
      return;
    }
    setItems((current) => [...current, { id: `${Date.now()}-${current.length}`, type: tool, value: next }]);
    setDraft('');
  }

  function addCurrent() {
    if (tool === 'date') {
      add(new Date().toLocaleString());
      return;
    }
    if (tool === 'sticker') {
      void choose({
        title: 'Pick a sticker',
        columns: 5,
        options: STICKERS.map((sticker) => ({ value: sticker, label: sticker, icon: sticker })),
      }).then((picked) => {
        if (picked) add(picked);
      });
      return;
    }
    if (!draft.trim()) {
      Alert.alert('Type something first', tool === 'qr' ? 'Type the link or words the QR code should hold, then tap Add.' : tool === 'barcode' ? 'Type the number or code, then tap Add.' : 'Type your text, then tap Add.');
      return;
    }
    add(draft);
  }

  function printCanvas() {
    const body = items
      .map((item) => {
        if (item.type === 'qr') return `<div>${qrSvg(item.value, 120)}</div>`;
        if (item.type === 'barcode') return `<div>${barcodeSvg(item.value)}</div>`;
        if (item.type === 'sticker') return `<div style="font-size:42px">${item.value}</div>`;
        return `<p style="font-size:18px;white-space:pre-wrap">${escapeHtml(item.value)}</p>`;
      })
      .join('');
    openPreview({
      title: 'Image & text',
      kind: 'canvas',
      html: madeHere(wrapPrintHtml(body)),
    });
  }

  return (
    <Screen title="Text & codes" eyebrow="Create" subtitle="Add text, stickers, a barcode, a QR code or the date, then print." tabBar={false} backdrop="flat">
      <View style={styles.canvas}>
        {items.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.placeholder}>
            Your page is empty. Pick a tool below, then tap Add.
          </ThemedText>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.item}>
              {item.type === 'qr' ? (
                <SvgXml xml={qrSvg(item.value, 96)} width={96} height={96} />
              ) : item.type === 'barcode' ? (
                <View style={styles.codePaper}>
                  <SvgXml xml={barcodeSvg(item.value, 200, 56)} width={200} height={56} />
                </View>
              ) : (
                <Text style={item.type === 'sticker' ? styles.sticker : styles.text}>{item.value}</Text>
              )}
            </View>
          ))
        )}
      </View>

      <View style={styles.tools}>
        <Chip label="Text" icon="text" selected={tool === 'text'} onPress={() => setTool('text')} />
        <Chip label="Sticker" icon="happy" selected={tool === 'sticker'} onPress={() => setTool('sticker')} />
        <Chip label="Barcode" icon="barcode" selected={tool === 'barcode'} onPress={() => setTool('barcode')} />
        <Chip label="QR" icon="qr-code" selected={tool === 'qr'} onPress={() => setTool('qr')} />
        <Chip label="Date" icon="calendar" selected={tool === 'date'} onPress={() => setTool('date')} />
      </View>

      {tool !== 'sticker' && tool !== 'date' ? (
        <TextInput
          value={draft}
          onChangeText={setDraft}
          maxLength={MAX_LENGTH[tool]}
          multiline={tool === 'text'}
          autoCapitalize={tool === 'text' ? 'sentences' : tool === 'barcode' ? 'characters' : 'none'}
          autoCorrect={tool === 'text'}
          accessibilityLabel={tool === 'qr' ? 'QR code text' : tool === 'barcode' ? 'Barcode text' : 'Text'}
          placeholder={tool === 'qr' ? 'Link or text' : tool === 'barcode' ? 'Number or code' : 'Type here'}
          placeholderTextColor={Colors.light.muted}
          style={styles.input}
        />
      ) : null}

      <View style={styles.row}>
        <PrimaryButton label="Add" icon="add" onPress={addCurrent} variant="secondary" compact style={styles.flex} />
        <PrimaryButton label="Undo" icon="arrow-undo" disabled={!items.length} onPress={() => setItems((current) => current.slice(0, -1))} variant="ghost" compact style={styles.flex} />
        <PrimaryButton label="Clear" icon="close-circle" disabled={!items.length} onPress={() => setItems([])} variant="ghost" compact style={styles.flex} />
      </View>
      <PrimaryButton label="Preview & print" icon="print" disabled={!items.length} onPress={printCanvas} />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  canvas: {
    minHeight: 280,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.primaryInk,
    backgroundColor: Colors.light.surface,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  placeholder: {
    textAlign: 'center',
    marginTop: 100,
  },
  item: {
    alignItems: 'center',
  },
  text: {
    fontSize: 18,
    color: Colors.light.text,
    fontFamily: 'Switzer-Bold',
  },
  // Codes are black on white paper, in dark mode too.
  codePaper: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.light.paper,
  },
  sticker: {
    fontSize: 40,
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    color: Colors.light.text,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
    paddingHorizontal: 8,
  },
})
);
