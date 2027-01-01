import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, themedStyles } from '@/constants/theme';
import { artFor } from '@/lib/dialog-art';
import type { AlertRequest } from '@/lib/dialog-types';

import { DialogButton } from './parts';
import { Slip, SlipArt } from './slip';

/** A message on a printed slip: the drawing, the title, the message, and the buttons in a row or a stack. */
export function AlertCard({ request, onPress }: { request: AlertRequest; onPress: (index: number) => void }) {
  const { height } = useWindowDimensions();
  const [showDetails, setShowDetails] = useState(false);
  const drawing = artFor(request);
  const row = request.layout === 'row';

  return (
    <Slip label={request.title} failed={request.failure || drawing.red}>
      <SlipArt {...drawing} />
      <View style={styles.words}>
      <Text accessibilityRole="header" accessibilityLiveRegion="assertive" maxFontSizeMultiplier={1.3} style={styles.title}>
        {request.title}
      </Text>
      {request.message ? (
        <ScrollView style={{ maxHeight: height * 0.38 }} showsVerticalScrollIndicator={false}>
          <ThemedText type="default" themeColor="textSecondary" style={styles.message} selectable>
            {request.message}
          </ThemedText>
        </ScrollView>
      ) : null}
      </View>

      {request.details ? (
        <View style={styles.details}>
          <Pressable accessibilityRole="button" onPress={() => setShowDetails((open) => !open)} hitSlop={8}>
            <Text maxFontSizeMultiplier={1.3} style={styles.detailsLink}>
              {showDetails ? 'Hide details' : 'Show details'}
            </Text>
          </Pressable>
          {showDetails ? (
            <>
              <ScrollView style={styles.detailsBox} contentContainerStyle={styles.detailsContent}>
                <ThemedText type="code" selectable themeColor="textSecondary">
                  {request.details}
                </ThemedText>
              </ScrollView>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => void Share.share({ message: `${request.title}\n${request.details}` }).catch(() => undefined)}>
                <Text maxFontSizeMultiplier={1.3} style={styles.detailsLink}>
                  Share details
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}

      <View style={[styles.buttons, row ? styles.buttonsRow : styles.buttonsStack]}>
        {request.buttons.map((button) => (
          <DialogButton
            key={button.index}
            label={button.text}
            emphasis={button.emphasis}
            style={button.style}
            fill={row}
            onPress={() => onPress(button.index)}
          />
        ))}
      </View>
    </Slip>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    words: {
      gap: 6,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 22,
      lineHeight: 27,
      letterSpacing: -0.5,
      color: Colors.light.text,
    },
    message: {
      fontSize: 15.5,
      lineHeight: 22,
    },
    details: {
      alignSelf: 'stretch',
      alignItems: 'flex-start',
      gap: 8,
    },
    detailsLink: {
      fontFamily: BrandFonts.semibold,
      fontSize: 14,
      color: Colors.light.primaryDark,
      paddingVertical: 4,
    },
    detailsBox: {
      alignSelf: 'stretch',
      maxHeight: 130,
      borderRadius: Radius.sm,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    detailsContent: {
      padding: 10,
    },
    buttons: {
      alignSelf: 'stretch',
      marginTop: 6,
      gap: 10,
    },
    buttonsRow: {
      flexDirection: 'row',
    },
    buttonsStack: {
      flexDirection: 'column',
    },
  })
);
