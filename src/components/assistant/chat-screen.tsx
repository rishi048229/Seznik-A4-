import { type Href, router } from 'expo-router';
import { useEffect, useReducer, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, type NativeScrollEvent, type NativeSyntheticEvent, StyleSheet, TextInput, View } from 'react-native';

import { ACTION_LABEL, ChatMessageView } from '@/components/assistant/chat-message';
import { ProviderMark } from '@/components/assistant/provider-mark';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { type AssistantMessage, chatReducer, type ChatMessage, initialChat, isBusy } from '@/lib/assistant/chat-reducer';
import { type ErrorAction, friendlyAssistantError, providerName, STARTERS, usageText } from '@/lib/assistant/messages';
import { attempt } from '@/lib/assistant/attempt';
import { deleteThread, errorCode, getThread, listThreads, streamChat } from '@/lib/assistant/phone-client';
import { MESSAGE_MAX, type Status } from '@/lib/assistant/types';
import { choose, confirm, showError, toast, withLoading } from '@/lib/dialog';

type Props = {
  status: Status;
  /** New usage numbers from a finished reply. */
  onUsage: (usage: { used: number; limit: number }) => void;
  /** Ask the parent to fetch the status again (plan or key changed on the server). */
  onStale: () => void;
};

let counter = 0;
/** Local ids for messages until the server's arrive (kept out of render for the React Compiler). */
function localId(prefix: string) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

function ago(at: number) {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

const NEW = '__new__';
const DELETE = '__delete__';

/** The connected assistant: header, messages, composer. */
export function ChatScreen({ status, onUsage, onStale }: Props) {
  const connection = status.connection!;
  const [state, dispatch] = useReducer(chatReducer, initialChat);
  const [draft, setDraft] = useState('');
  const list = useRef<FlatList<ChatMessage>>(null);
  /** The person is reading the latest message: keep following the stream. Only read in handlers. */
  const atBottom = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const busy = isBusy(state);
  const provider = connection.provider;
  // The open chat was made with another AI or model: the next message starts a new chat.
  const stale = !!state.threadId && !!state.model && (state.model !== connection.model || state.provider !== connection.provider);

  // Leaving the screen ends a reply that is still coming in.
  useEffect(() => () => abort.current?.abort(), []);

  function follow(animated = true) {
    atBottom.current = true;
    requestAnimationFrame(() => list.current?.scrollToEnd({ animated }));
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    atBottom.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    if (message.length > MESSAGE_MAX) {
      toast({ message: `Keep a message under ${MESSAGE_MAX.toLocaleString('en-IN')} characters.`, tone: 'warning' });
      return;
    }
    const first = await sendOnce(message, stale);
    if (first === 'moved') {
      // The thread belongs to the old AI or model: carry the message over to a new chat.
      toast({ message: 'You changed the AI or model, so this went to a new chat.', tone: 'info' });
      await sendOnce(message, true);
    }
  }

  /** One request. 'moved' when the server says the thread is bound to another model (nothing was sent). */
  async function sendOnce(message: string, fresh: boolean): Promise<'ok' | 'moved'> {
    if (fresh) dispatch({ type: 'new' });
    const controller = new AbortController();
    abort.current = controller;
    const progress = { started: false };
    dispatch({ type: 'send', userId: localId('u'), assistantId: localId('a'), text: message, at: Date.now() });
    setDraft('');
    follow();
    const result = await attempt(() =>
      streamChat({
        threadId: fresh ? null : state.threadId,
        message,
        signal: controller.signal,
        onEvent: (event) => {
          progress.started = true;
          dispatch({ type: 'event', event });
          if (event.type === 'done' && event.usage.used >= 0) onUsage(event.usage);
          if (event.type === 'error' && event.code === 'key_invalid') onStale();
        },
      }),
    );
    if (abort.current === controller) abort.current = null;
    if (result.ok) {
      dispatch({ type: 'ended' });
      return 'ok';
    }
    if (controller.signal.aborted) {
      dispatch({ type: 'stopped' });
      return 'ok';
    }
    const code = errorCode(result.error);
    const friendly = friendlyAssistantError(code, provider);
    if (progress.started) {
      dispatch({ type: 'streamFailed', error: { code, message: friendly.message } });
      return 'ok';
    }
    dispatch({ type: 'requestFailed', error: { code, message: friendly.message } });
    if (code === 'thread_model_changed' && !fresh) {
      dispatch({ type: 'dismissNotice' });
      return 'moved';
    }
    // Not sent: give the text back so nothing typed is lost.
    setDraft((current) => current || message);
    if (code === 'limit_reached') onUsage({ used: status.usage.limit, limit: status.usage.limit });
    if (code === 'plan_required' || code === 'no_key' || code === 'assistant_off') onStale();
    return 'ok';
  }

  function stop() {
    abort.current?.abort();
  }

  function newChat() {
    abort.current?.abort();
    dispatch({ type: 'new' });
    setDraft('');
  }

  async function open(threadId: string) {
    abort.current?.abort();
    dispatch({ type: 'loading', threadId });
    const result = await attempt(() => getThread(threadId));
    if (result.ok) {
      dispatch({ type: 'loaded', detail: result.value });
      follow(false);
      return;
    }
    const code = errorCode(result.error);
    dispatch({ type: 'loadFailed', threadId, error: { code, message: friendlyAssistantError(code, provider).message } });
  }

  async function threads() {
    const loaded = await attempt(() => withLoading('Loading your chats…', () => listThreads()));
    if (!loaded.ok) {
      showError('Could not load your chats', new Error(friendlyAssistantError(errorCode(loaded.error), provider).message));
      return;
    }
    const items = loaded.value;
    const choice = await choose<string>({
      title: 'Your chats',
      message: items.length ? undefined : 'No saved chats yet.',
      options: [
        { value: NEW, label: 'New chat', icon: 'add-circle' },
        ...items.map((t) => ({
          value: t.id,
          label: t.title || 'Untitled chat',
          hint: `${providerName(t.provider)} · ${t.model} · ${ago(t.updatedAt)}${t.id === state.threadId ? ' · open now' : ''}`,
          icon: 'chatbubbles',
        })),
        ...(state.threadId ? [{ value: DELETE, label: 'Delete this chat', icon: 'trash', destructive: true }] : []),
      ],
    });
    if (!choice) return;
    if (choice === NEW) newChat();
    else if (choice === DELETE) await removeThread();
    else if (choice !== state.threadId) await open(choice);
  }

  async function removeThread() {
    const id = state.threadId;
    if (!id) return;
    const ok = await confirm({ title: 'Delete this chat?', message: 'The messages are removed. Bills it made stay in your bill book.', confirmLabel: 'Delete chat', tone: 'danger' });
    if (!ok) return;
    const result = await attempt(() => deleteThread(id));
    if (!result.ok) {
      showError('Could not delete the chat', new Error(friendlyAssistantError(errorCode(result.error), provider).message));
      return;
    }
    newChat();
    toast({ message: 'Chat deleted', tone: 'success' });
  }

  function act(action: Exclude<ErrorAction, null>, message?: AssistantMessage) {
    if (action === 'reconnect') router.push(`/assistant/connect?provider=${provider}` as Href);
    else if (action === 'new-chat') newChat();
    else if (action === 'plan' || action === 'sign-in') {
      if (action === 'sign-in') router.push('/auth' as Href);
      else onStale();
    } else if (action === 'retry') {
      if (message) {
        // Ask again with the question this reply was for.
        const index = state.messages.findIndex((m) => m.id === message.id);
        const question = state.messages
          .slice(0, index < 0 ? undefined : index)
          .reverse()
          .find((m) => m.role === 'user');
        if (question) void send(question.text);
      } else if (draft.trim()) void send(draft);
      dispatch({ type: 'dismissNotice' });
    }
  }

  const notice = state.notice ? friendlyAssistantError(state.notice.code, provider) : null;
  const usage = state.usage ?? status.usage;
  const empty = state.messages.length === 0 && state.phase !== 'loading';

  const header = (
    <View style={styles.headerButtons}>
      <HeaderButton icon="create-outline" label="New chat" onPress={newChat} />
      <HeaderButton icon="chatbubbles-outline" label="Your chats" onPress={() => void threads()} />
      <HeaderButton icon="settings-outline" label="Assistant settings" onPress={() => router.push('/assistant/settings' as Href)} />
    </View>
  );

  const composer = (
    <View style={styles.composerWrap}>
      {notice ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <AppIcon name="alert-circle" size={18} color={Colors.light.danger} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">{notice.title}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {notice.message}
            </ThemedText>
          </View>
          {notice.action ? (
            <AnimatedPressable onPress={() => act(notice.action as Exclude<ErrorAction, null>)} style={styles.noticeButton}>
              <ThemedText type="smallBold" themeColor="primaryDark">
                {ACTION_LABEL[notice.action]}
              </ThemedText>
            </AnimatedPressable>
          ) : null}
          <AnimatedPressable accessibilityLabel="Dismiss" onPress={() => dispatch({ type: 'dismissNotice' })} style={styles.noticeClose}>
            <AppIcon name="close" size={18} color={Colors.light.textSecondary} />
          </AnimatedPressable>
        </View>
      ) : null}
      {stale && !busy ? (
        <ThemedText type="caption" themeColor="textSecondary">
          This chat used {providerName(state.provider)} · {state.model}. Your next message starts a new chat with {connection.model}.
        </ThemedText>
      ) : null}
      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Ask for a bill, a customer, a change…"
          placeholderTextColor={Colors.light.muted}
          multiline
          maxLength={MESSAGE_MAX}
          style={styles.input}
          onFocus={() => follow()}
          accessibilityLabel="Message"
        />
        {busy ? (
          <AnimatedPressable accessibilityLabel="Stop" onPress={stop} style={[styles.send, styles.stop]}>
            <View style={styles.stopSquare} />
          </AnimatedPressable>
        ) : (
          <AnimatedPressable accessibilityLabel="Send" disabled={!draft.trim()} onPress={() => void send(draft)} style={[styles.send, !draft.trim() && styles.sendOff]}>
            <AppIcon name="arrow-up" size={22} color={Colors.light.onPrimary} />
          </AnimatedPressable>
        )}
      </View>
    </View>
  );

  return (
    <Screen title="Assistant" eyebrow="Seznik" tabBar={false} scroll={false} headerRight={header} footer={composer}>
      <View style={styles.meta}>
        <ProviderMark provider={provider} size={26} />
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.flex}>
          {providerName(provider)} · {connection.model}
        </ThemedText>
        {usageText(usage) ? (
          <View style={styles.usage} accessibilityLabel={`${usage.used} of ${usage.limit} messages used this month`}>
            <ThemedText type="caption" style={styles.usageText}>
              {usageText(usage)}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {state.phase === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.light.primaryInk} />
        </View>
      ) : empty ? (
        <View style={styles.empty}>
          <ThemedText type="subheading">What should we make?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Ask in plain words. Bills it makes are saved to your bill book and show up here with a Print button.
          </ThemedText>
          <View style={styles.starters}>
            {STARTERS.map((text) => (
              <AnimatedPressable key={text} onPress={() => void send(text)} style={styles.starter}>
                <AppIcon name="sparkles" size={16} color={Colors.light.primaryInk} />
                <ThemedText type="small" style={styles.flex}>
                  {text}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          ref={list}
          data={state.messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <ChatMessageView message={item} provider={provider} onAction={act} />}
          contentContainerStyle={styles.listContent}
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onScroll={onScroll}
          scrollEventThrottle={64}
          onContentSizeChange={() => {
            if (atBottom.current) list.current?.scrollToEnd({ animated: false });
          }}
          onLayout={() => {
            // The keyboard opened or closed (the screen got shorter): keep the latest message in view.
            if (atBottom.current) list.current?.scrollToEnd({ animated: false });
          }}
        />
      )}
    </Screen>
  );
}

function HeaderButton({ icon, label, onPress }: { icon: AppIconName; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} style={styles.headerButton}>
      <AppIcon name={icon} size={20} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    headerButtons: { flexDirection: 'row', gap: 6 },
    headerButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: Glass.fillStrong,
      borderWidth: 1,
      borderColor: Glass.border,
      boxShadow: Glass.shadow,
      alignItems: 'center',
      justifyContent: 'center',
    },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -Spacing.two },
    usage: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: Glass.greenFill,
    },
    usageText: { fontFamily: BrandFonts.semibold, color: Colors.light.primaryDark },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    empty: { flex: 1, gap: Spacing.two, paddingTop: Spacing.two },
    starters: { gap: Spacing.two, marginTop: Spacing.two },
    starter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 14,
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    list: { flex: 1, marginHorizontal: -Spacing.four },
    listContent: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.three, gap: Spacing.three },
    composerWrap: { gap: 8 },
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 10,
      borderRadius: 16,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    noticeButton: { paddingHorizontal: 6, paddingVertical: 6 },
    noticeClose: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    input: {
      flex: 1,
      minHeight: 48,
      maxHeight: 140,
      borderRadius: 24,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: Colors.light.surfaceRaised,
      borderWidth: 1,
      borderColor: Colors.light.borderStrong,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 16,
      textAlignVertical: 'top',
    },
    send: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: Colors.light.primaryInk,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendOff: { opacity: 0.4 },
    stop: { backgroundColor: Colors.light.text },
    stopSquare: { width: 14, height: 14, borderRadius: 3, backgroundColor: Colors.light.background },
  }),
);
