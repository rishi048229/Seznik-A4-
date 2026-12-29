import { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { unlock, useAppLock } from '@/lib/app-lock';

/** Covers everything until the phone's owner unlocks it. Also covers the first moment, before the setting is read. */
export function AppLockScreen() {
  const { ready, locked } = useAppLock();
  useEffect(() => {
    if (!locked) return;
    void unlock();
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => back.remove();
  }, [locked]);
  if (ready && !locked) return null;
  return (
    <View style={styles.cover} accessibilityViewIsModal>
      {locked ? (
        <>
          <StoryIcon name="lock-closed" size={96} />
          <ThemedText type="subheading">Seznik A4 is locked</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Use your fingerprint, face or phone PIN to open it.
          </ThemedText>
          <PrimaryButton label="Unlock" icon="lock-open" onPress={() => void unlock()} />
        </>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    cover: { ...StyleSheet.absoluteFill, zIndex: 5000, elevation: 50, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four, backgroundColor: Colors.light.background },
    center: { textAlign: 'center' },
  }),
);
