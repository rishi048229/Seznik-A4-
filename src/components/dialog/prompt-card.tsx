import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BrandFonts } from '@/constants/theme';
import { titleSize } from '@/lib/dialog-art';
import type { PromptRequest } from '@/lib/dialog-types';

import { DialogButton } from './parts';
import { Poster, posterColors, PosterTitle, Rise } from './poster';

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

  const colors = posterColors('black');

  function submit() {
    const problem = request.validate?.(value);
    if (problem) {
      setError(problem);
      return;
    }
    onSubmit(value);
  }

  return (
    <Poster color="black" label={request.title}>
      <Rise>
        <PosterTitle text={request.title} color="black" size={Math.min(30, titleSize(request.title))} />
      </Rise>
      {request.message ? (
        <Text maxFontSizeMultiplier={1.3} style={[styles.message, { color: colors.ink }]}>
          {request.message}
        </Text>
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
        placeholderTextColor="#6B736F"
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
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={[styles.error, { color: colors.ink }]}>
          {error}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <DialogButton label={request.cancelLabel} emphasis="quiet" style="cancel" on={colors} onPress={onCancel} />
        <DialogButton label={request.confirmLabel} emphasis="primary" style="default" on={colors} onPress={submit} />
      </View>
    </Poster>
  );
}

const styles = StyleSheet.create({
  message: { fontFamily: BrandFonts.medium, fontSize: 16, lineHeight: 23 },
  // White on both the black card and the light one, so what is typed is always black on white.
  input: {
    minHeight: 54,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: BrandFonts.medium,
    fontSize: 17,
    color: '#111513',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#9AA39E',
  },
  inputMulti: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  inputFocused: { borderColor: '#00B451' },
  inputError: { borderColor: '#D63A2B' },
  error: { fontFamily: BrandFonts.semibold, fontSize: 14, lineHeight: 19 },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 6 },
});
