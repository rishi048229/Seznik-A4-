import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { ActionRow, Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { HEAD_OPTIONS, LIMITS, PAPER_KIND_OPTIONS, ROLL_LENGTH_OPTIONS, SHEET_SIZE_OPTIONS, isCalibrated } from '@/lib/printer/paper';
import { savePaperSetup, usePaperSetup } from '@/lib/printer/paper-store';

const KIND_ART = { roll: 'paperRoll', sheet: 'sheetA4', mark: 'blackMark' } as const;
export const PAPER_KINDS = PAPER_KIND_OPTIONS.map((option) => ({ ...option, art: KIND_ART[option.value] }));

const HEADS_SHOWN = HEAD_OPTIONS.map((option) => ({ ...option, value: String(option.value) }));

/** Which paper is in the printer (roll, sheets or black mark), its length, and the Calibrate button. */
export function PaperPicker({ showLength = true }: { showLength?: boolean }) {
  const setup = usePaperSetup();
  const calibrated = isCalibrated(setup.calibration[setup.kind]);
  return (
    <>
      <SettingGroup title="Paper in the printer">
        <Segmented options={PAPER_KINDS} value={setup.kind} onChange={(kind) => void savePaperSetup({ kind })} />
      </SettingGroup>
      {showLength && setup.kind === 'roll' ? (
        <SettingGroup title="Page length">
          <Segmented options={ROLL_LENGTH_OPTIONS} value={setup.rollLength} onChange={(rollLength) => void savePaperSetup({ rollLength })} columns={2} />
          {setup.rollLength === 'custom' ? <LengthBox saved={setup.rollMm} /> : null}
        </SettingGroup>
      ) : null}
      {setup.kind !== 'roll' ? (
        <SettingGroup title="Paper size">
          <Segmented options={SHEET_SIZE_OPTIONS} value={setup.size} onChange={(size) => void savePaperSetup({ size })} />
        </SettingGroup>
      ) : null}
      <SettingGroup title="Print head">
        <Segmented options={HEADS_SHOWN} value={String(setup.headDpi)} onChange={(head) => void savePaperSetup({ headDpi: head === '200' ? 200 : 300 })} />
      </SettingGroup>
      <ActionRow
        art="ruler"
        title="Calibrate paper"
        hint={calibrated ? 'Done for this paper. Tap to do it again.' : 'If the print sits too high, low or to one side'}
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
