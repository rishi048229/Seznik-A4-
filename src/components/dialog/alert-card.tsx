import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Radius, themedStyles } from '@/constants/theme';
import type { AlertRequest } from '@/lib/dialog-types';

import { DialogButton, ToneIcon } from './parts';

/** The centred card: icon, title, message, and the buttons in a row or a stack. */
export function AlertCard({ request, onPress }: { request: AlertRequest; onPress: (index: number) => void }) {
  const { height } = useWindowDimensions();
  const [showDetails, setShowDetails] = useState(false);
  const longMessage = Boolean(request.message && (request.message.includes('\n') || request.message.length > 110));
  const row = request.layout === 'row';

  return (
    <View style={styles.card} accessibilityViewIsModal accessibilityLabel={request.title}>
      <ToneIcon tone={request.tone} failure={request.failure} />
      <Text accessibilityRole="header" accessibilityLiveRegion="assertive" maxFontSizeMultiplier={1.3} style={styles.title}>
        {request.title}
      </Text>
      {request.message ? (
        <ScrollView style={{ maxHeight: height * 0.38 }} contentContainerStyle={styles.messageBox} showsVerticalScrollIndicator={false}>
          <ThemedText type="default" themeColor="textSecondary" style={[styles.message, longMessage && styles.messageLeft]} selectable>
            {request.message}
          </ThemedText>
        </ScrollView>
      ) : null}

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
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      width: '100%',
      maxWidth: 380,
      alignItems: 'center',
      gap: 10,
      padding: 22,
      paddingTop: 26,
      borderRadius: 26,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      boxShadow: Glass.shadowStrong,
    },
    title: {
      fontFamily: BrandFonts.bold,
      fontSize: 20,
      lineHeight: 26,
      letterSpacing: -0.3,
      textAlign: 'center',
      color: Colors.light.text,
      marginTop: 6,
    },
    messageBox: {
      alignItems: 'center',
    },
    message: {
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
    },
    messageLeft: {
      textAlign: 'left',
      alignSelf: 'stretch',
    },
    details: {
      alignSelf: 'stretch',
      alignItems: 'center',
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
      marginTop: 12,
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
