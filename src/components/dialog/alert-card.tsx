import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BrandFonts, Radius } from '@/constants/theme';
import { posterFor } from '@/lib/dialog-art';
import type { AlertRequest } from '@/lib/dialog-types';

import { DialogButton } from './parts';
import { Poster, posterColors, PosterTitle, Rise } from './poster';

/** A message in very large words on green (done), red (a problem) or black (a question). */
export function AlertCard({ request, onPress }: { request: AlertRequest; onPress: (index: number) => void }) {
  const { height } = useWindowDimensions();
  const [showDetails, setShowDetails] = useState(false);
  const { color, scene, test } = posterFor(request);
  const colors = posterColors(color);
  const ink = { color: colors.ink };
  const row = request.layout === 'row';

  return (
    <Poster color={color} label={request.title} scene={scene} test={test}>
      <Rise>
        <PosterTitle text={request.title} color={color} />
      </Rise>
      {request.message ? (
        <Rise late>
          <ScrollView style={{ maxHeight: height * (scene ? 0.24 : 0.36) }} showsVerticalScrollIndicator={false}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.message, ink]} selectable>
              {request.message}
            </Text>
          </ScrollView>
        </Rise>
      ) : null}

      {request.details ? (
        <View style={styles.details}>
          <Pressable accessibilityRole="button" onPress={() => setShowDetails((open) => !open)} hitSlop={8}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.link, ink]}>
              {showDetails ? 'Hide details' : 'Show details'}
            </Text>
          </Pressable>
          {showDetails ? (
            <>
              <ScrollView style={styles.detailsBox} contentContainerStyle={styles.detailsContent}>
                <Text selectable style={[styles.code, ink]}>
                  {request.details}
                </Text>
              </ScrollView>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => void Share.share({ message: `${request.title}\n${request.details}` }).catch(() => undefined)}>
                <Text maxFontSizeMultiplier={1.3} style={[styles.link, ink]}>
                  Share details
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}

      <View style={[styles.buttons, row && styles.buttonsRow]}>
        {request.buttons.map((button) => (
          <DialogButton key={button.index} label={button.text} emphasis={button.emphasis} style={button.style} fill={row} on={colors} onPress={() => onPress(button.index)} />
        ))}
      </View>
    </Poster>
  );
}

const styles = StyleSheet.create({
  message: { fontFamily: BrandFonts.medium, fontSize: 16.5, lineHeight: 23.5 },
  details: { alignItems: 'flex-start', gap: 8 },
  link: { fontFamily: BrandFonts.semibold, fontSize: 15, paddingVertical: 4, textDecorationLine: 'underline' },
  detailsBox: { alignSelf: 'stretch', maxHeight: 120, borderRadius: Radius.sm, backgroundColor: 'rgba(0, 0, 0, 0.16)' },
  detailsContent: { padding: 10 },
  code: { fontFamily: 'monospace', fontSize: 12.5, lineHeight: 18 },
  buttons: { marginTop: 10, gap: 8 },
  buttonsRow: { flexDirection: 'row' },
});
