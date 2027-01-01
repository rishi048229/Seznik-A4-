import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, themedStyles } from '@/constants/theme';
import { artFor } from '@/lib/dialog-art';
import type { PromptRequest } from '@/lib/dialog-types';

import { DialogButton } from './parts';
import { Slip, SlipArt } from './slip';

/** A question with a text box. The keyboard is handled by the host (it lifts the card). */
export function PromptCard({
  request,
  onSubmit,
  onCancel,
}: {
  request: PromptRequest;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(request.initialValue);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  function submit() {
    const problem = request.validate?.(value);
    if (problem) {
      setError(problem);
      return;
    }
    onSubmit(value);
  }

  return (
    <Slip label={request.title}>
      <View style={styles.head}>
        <SlipArt {...artFor(request)} size={34} />
      <Text accessibilityRole="header" accessibilityLiveRegion="assertive" maxFontSizeMultiplier={1.3} style={styles.title}>
        {request.title}
      </Text>
      </View>
      {request.message ? (
        <ThemedText type="default" themeColor="textSecondary" style={styles.message}>
          {request.message}
        </ThemedText>
      ) : null}
      <TextInput
        autoFocus
        selectTextOnFocus
        value={value}
        onChangeText={(text) => {
          setValue(text);
          if (error) setError(null);
        }}
        placeholder={request.placeholder}
        placeholderTextColor={Colors.light.muted}
        keyboardType={request.keyboardType}
        secureTextEntry={request.secure}
        multiline={request.multiline}
        maxLength={request.maxLength}
        returnKeyType={request.multiline ? 'default' : 'done'}
        onSubmitEditing={request.multiline ? undefined : submit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={request.placeholder ?? request.title}
        maxFontSizeMultiplier={1.3}
        style={[styles.input, request.multiline && styles.inputMulti, focused && styles.inputFocused, error ? styles.inputError : null]}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={styles.error}>
          {error}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <DialogButton label={request.cancelLabel} emphasis="quiet" style="cancel" onPress={onCancel} />
        <DialogButton label={request.confirmLabel} emphasis="primary" style="default" onPress={submit} />
      </View>
    </Slip>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    title: {
      flex: 1,
      fontFamily: BrandFonts.bold,
      fontSize: 20,
      lineHeight: 25,
      letterSpacing: -0.4,
      color: Colors.light.text,
    },
    message: {
      fontSize: 15,
      lineHeight: 22,
    },
    input: {
      minHeight: 52,
      borderRadius: Radius.md,
      paddingHorizontal: 14,
      fontFamily: BrandFonts.medium,
      fontSize: 16,
      color: Colors.light.text,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1.5,
      borderColor: Colors.light.border,
    },
    inputMulti: {
      minHeight: 96,
      paddingTop: 12,
      textAlignVertical: 'top',
    },
    inputFocused: {
      borderColor: Colors.light.primary,
    },
    inputError: {
      borderColor: Colors.light.danger,
    },
    error: {
      fontFamily: BrandFonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: Colors.light.danger,
    },
    buttons: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 6,
    },
  })
);
