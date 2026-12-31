import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Wraps the body of a screen. If something in it throws while drawing, the header and back button
 * stay and this card replaces the content, instead of the whole app showing a crash page.
 * Errors thrown outside a Screen's body still reach the app-level boundary in app/_layout.tsx.
 */
export class ScreenErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('Screen error:', error.message, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <Fallback error={error} reset={() => this.setState({ error: null })} />;
  }
}

function Fallback({ error, reset }: { error: Error; reset: () => void }) {
  const report = `Seznik A4 screen error\n${error.name}: ${error.message}\n\n${error.stack ?? ''}`;
  return (
    <View style={styles.card} accessibilityRole="alert">
      <ThemedText type="subheading">Something went wrong</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        This part of the screen hit a problem. Nothing you saved is lost.
      </ThemedText>
      <PrimaryButton label="Try again" icon="refresh" onPress={reset} />
      <PrimaryButton
        label="Go back"
        icon="chevron-back"
        variant="secondary"
        onPress={() => {
          try {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          } catch {
            reset();
          }
        }}
      />
      <PrimaryButton label="Report this" icon="share-social" variant="ghost" onPress={() => void Share.share({ message: report })} />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      gap: Spacing.three,
      padding: Spacing.four,
      borderRadius: 24,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
  })
);
