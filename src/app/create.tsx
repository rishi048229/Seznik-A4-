import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { choose } from '@/lib/dialog';
import { Chip } from '@/components/chip';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { wrapPrintHtml } from '@/lib/documents/html';
import { openPreview } from '@/lib/open-preview';
import { barcodeSvg, qrSvg } from '@/lib/printables/codes';

type Tool = 'text' | 'sticker' | 'barcode' | 'qr' | 'date';
type CanvasItem = { id: string; type: Tool; value: string };

const STICKERS = ['⭐', '❤️', '🔥', '✨', '🦋', '🌸', '⚡', '💎', '😊', '🎯'];

export default function CreateScreen() {
  const [items, setItems] = useState<CanvasItem[]>([]);
  const [tool, setTool] = useState<Tool>('text');
  const [draft, setDraft] = useState('');

  function add(value: string) {
    const next = value.trim();
    if (!next) return;
    setItems((current) => [...current, { id: `${Date.now()}`, type: tool, value: next }]);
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
    add(draft || (tool === 'qr' ? 'https://' : tool === 'barcode' ? 'A4PRINT' : 'Text'));
  }

  function printCanvas() {
    const body = items
      .map((item) => {
        if (item.type === 'qr') return `<div>${qrSvg(item.value, 120)}</div>`;
        if (item.type === 'barcode') return `<div>${barcodeSvg(item.value)}</div>`;
        if (item.type === 'sticker') return `<div style="font-size:42px">${item.value}</div>`;
        return `<p style="font-size:18px">${item.value}</p>`;
      })
      .join('');
    openPreview({
      title: 'Image & text',
      kind: 'canvas',
      html: wrapPrintHtml(body || '<p>Empty page</p>'),
    });
  }

  return (
    <Screen title="Text & codes" eyebrow="Create" subtitle="Add text, stickers, a barcode, a QR code or the date, then print." tabBar={false} backdrop="flat">
      <View style={styles.canvas}>
        {items.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.placeholder}>
            210mm A4 canvas — tap a tool below
          </ThemedText>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.item}>
              {item.type === 'qr' ? (
                <SvgXml xml={qrSvg(item.value, 96)} width={96} height={96} />
              ) : item.type === 'barcode' ? (
                <SvgXml xml={barcodeSvg(item.value, 200, 56)} width={200} height={56} />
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
          placeholder={tool === 'qr' ? 'URL or text' : tool === 'barcode' ? 'Code text' : 'Type here'}
          placeholderTextColor={Colors.light.muted}
          style={styles.input}
        />
      ) : null}

      <View style={styles.row}>
        <PrimaryButton label="Add" icon="add" onPress={addCurrent} variant="secondary" style={styles.flex} />
        <PrimaryButton label="Undo" icon="arrow-undo" onPress={() => setItems((current) => current.slice(0, -1))} variant="ghost" style={styles.flex} />
        <PrimaryButton label="Clear" icon="close-circle" onPress={() => setItems([])} variant="ghost" style={styles.flex} />
      </View>
      <PrimaryButton label="Print" icon="print" onPress={printCanvas} />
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
