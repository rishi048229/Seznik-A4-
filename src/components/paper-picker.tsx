import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { LIMITS, PAPER_KIND_OPTIONS, ROLL_LENGTH_OPTIONS, isCalibrated } from '@/lib/printer/paper';
import { savePaperSetup, usePaperSetup } from '@/lib/printer/paper-store';

/** Which paper is in the printer (roll or A4 sheets), the roll's page length, and the Calibrate button. */
export function PaperPicker({ showLength = true }: { showLength?: boolean }) {
  const setup = usePaperSetup();
  const calibrated = isCalibrated(setup.calibration[setup.kind]);
  return (
    <>
      <SettingGroup title="Paper in the printer" note={PAPER_KIND_OPTIONS.find((option) => option.value === setup.kind)?.hint}>
        <Segmented options={PAPER_KIND_OPTIONS} value={setup.kind} onChange={(kind) => void savePaperSetup({ kind })} />
      </SettingGroup>
      {showLength && setup.kind === 'roll' ? (
        <SettingGroup title="Page length" note={ROLL_LENGTH_OPTIONS.find((option) => option.value === setup.rollLength)?.hint}>
          <Segmented options={ROLL_LENGTH_OPTIONS} value={setup.rollLength} onChange={(rollLength) => void savePaperSetup({ rollLength })} />
          {setup.rollLength === 'custom' ? <LengthBox saved={setup.rollMm} /> : null}
        </SettingGroup>
      ) : null}
      <PrimaryButton
        label={calibrated ? 'Calibrate paper again' : 'Calibrate paper'}
        icon="options"
        variant="secondary"
        compact
        onPress={() => router.push(`/calibrate?kind=${setup.kind}` as Href)}
      />
    </>
  );
}

function LengthBox({ saved }: { saved: number }) {
  // The box keeps what is typed; only a length the printer can use is saved.
  const [text, setText] = useState(String(saved));
  const { min, max } = LIMITS.rollMm;
  const value = Number(text);
  const valid = value >= min && value <= max;
  return (
    <View>
      <TextInput
        value={text}
        onChangeText={(typed) => {
          const next = typed.replace(/\D/g, '').slice(0, 3);
          setText(next);
          if (Number(next) >= min && Number(next) <= max) void savePaperSetup({ rollMm: Number(next) });
        }}
        keyboardType="number-pad"
        placeholder="297"
        placeholderTextColor={Colors.light.textSecondary}
        accessibilityLabel="Page length in millimetres"
        style={controlStyles.input}
      />
      <ThemedText type="caption" themeColor={valid ? 'textSecondary' : 'danger'}>
        {valid ? 'Millimetres. A longer page is made smaller to fit.' : `Type a length from ${min} to ${max} mm. Printing at ${saved} mm until then.`}
      </ThemedText>
    </View>
  );
}
