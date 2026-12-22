import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AssistantBillCard } from '@/components/assistant/bill-card';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import type { AssistantMessage, ChatMessage, ToolChip } from '@/lib/assistant/chat-reducer';
import { type ErrorAction, friendlyAssistantError } from '@/lib/assistant/messages';

type Props = {
  message: ChatMessage;
  provider: string;
  onAction: (action: Exclude<ErrorAction, null>, message: AssistantMessage) => void;
};

export function ChatMessageView({ message, provider, onAction }: Props) {
  if (message.role === 'user') {
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          <Text selectable maxFontSizeMultiplier={1.3} style={styles.userText}>
            {message.text}
          </Text>
        </View>
      </View>
    );
  }
  const waiting = message.streaming && !message.text && message.tools.length === 0 && message.cards.length === 0;
  const friendly = message.error ? friendlyAssistantError(message.error.code, provider) : null;
  return (
    <View style={styles.assistant}>
      {message.tools.length ? (
        <View style={styles.tools}>
          {message.tools.map((tool) => (
            <ToolChipView key={tool.id} tool={tool} />
          ))}
        </View>
      ) : null}
      {waiting ? (
        <View style={styles.thinking}>
          <ActivityIndicator size="small" color={Colors.light.primaryInk} />
          <ThemedText type="small" themeColor="textSecondary">
            Thinking…
          </ThemedText>
        </View>
      ) : null}
      {message.text ? <RichText text={message.text} streaming={message.streaming} /> : null}
      {message.cards.map((card) => (
        <AssistantBillCard key={card.document.id} card={card} />
      ))}
      {message.stopped ? (
        <ThemedText type="caption" themeColor="textSecondary">
          Stopped
        </ThemedText>
      ) : null}
      {friendly ? (
        <View style={styles.error}>
          <AppIcon name="alert-circle" size={18} color={Colors.light.danger} />
          <View style={styles.flex}>
            <ThemedText type="smallBold" style={styles.errorText}>
              {friendly.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {friendly.message}
            </ThemedText>
            {friendly.action ? (
              <AnimatedPressable onPress={() => onAction(friendly.action as Exclude<ErrorAction, null>, message)} style={styles.errorButton}>
                <ThemedText type="smallBold" themeColor="primaryDark">
                  {ACTION_LABEL[friendly.action]}
                </ThemedText>
              </AnimatedPressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export const ACTION_LABEL: Record<Exclude<ErrorAction, null>, string> = {
  reconnect: 'Reconnect',
  'new-chat': 'Start a new chat',
  retry: 'Try again',
  plan: 'Check my plan',
  'sign-in': 'Sign in',
};

function ToolChipView({ tool }: { tool: ToolChip }) {
  return (
    <View style={[styles.chip, tool.status === 'error' && styles.chipError]} accessibilityLabel={`${tool.label}, ${tool.status === 'running' ? 'working' : tool.status === 'done' ? 'done' : 'failed'}`}>
      {tool.status === 'running' ? (
        <ActivityIndicator size="small" color={Colors.light.primaryInk} style={styles.chipSpinner} />
      ) : (
        <AppIcon name={tool.status === 'done' ? 'checkmark-circle' : 'close-circle'} size={14} color={tool.status === 'done' ? Colors.light.primaryInk : Colors.light.danger} />
      )}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.chipText}>
        {tool.label}
      </Text>
    </View>
  );
}

/** Markdown-ish text: paragraphs, "- " bullets and **bold**. */
function RichText({ text, streaming }: { text: string; streaming: boolean }) {
  const lines = text.split('\n');
  return (
    <View style={styles.text}>
      {lines.map((line, index) => {
        const bullet = /^\s*[-*•]\s+/.test(line);
        const heading = /^#{1,6}\s+/.test(line);
        const body = line.replace(/^\s*[-*•]\s+/, '').replace(/^#{1,6}\s+/, '');
        const last = index === lines.length - 1;
        if (!body.trim()) return <View key={index} style={styles.gap} />;
        return (
          <View key={index} style={bullet ? styles.bulletRow : null}>
            {bullet ? <Text style={styles.body}>•</Text> : null}
            <Text selectable maxFontSizeMultiplier={1.3} style={[styles.body, bullet && styles.flex, heading && styles.bold]}>
              {bold(body)}
              {streaming && last ? <Text style={styles.caret}> ▍</Text> : null}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function bold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    /^\*\*[^*]+\*\*$/.test(part) ? (
      <Text key={i} style={styles.bold}>
        {part.slice(2, -2)}
      </Text>
    ) : (
      part
    ),
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    userRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingLeft: 48 },
    userBubble: {
      backgroundColor: Colors.light.primaryInk,
      borderRadius: 20,
      borderBottomRightRadius: 6,
      paddingHorizontal: 14,
      paddingVertical: 10,
      maxWidth: '100%',
    },
    userText: { color: Colors.light.onPrimary, fontFamily: BrandFonts.medium, fontSize: 16, lineHeight: 22 },
    assistant: { gap: Spacing.two, paddingRight: 12 },
    tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      maxWidth: '100%',
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: Glass.greenFill,
    },
    chipError: { backgroundColor: 'rgba(220, 60, 60, 0.12)' },
    chipSpinner: { transform: [{ scale: 0.7 }], width: 14, height: 14 },
    chipText: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.text, flexShrink: 1 },
    thinking: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    text: { gap: 2 },
    body: { fontFamily: BrandFonts.regular, fontSize: 16, lineHeight: 23, color: Colors.light.text },
    bold: { fontFamily: BrandFonts.semibold },
    bulletRow: { flexDirection: 'row', gap: 8, paddingLeft: 4 },
    gap: { height: 6 },
    caret: { color: Colors.light.primary },
    error: {
      flexDirection: 'row',
      gap: 8,
      padding: 12,
      borderRadius: 16,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    errorText: { color: Colors.light.danger },
    errorButton: { alignSelf: 'flex-start', paddingVertical: 8 },
  }),
);
