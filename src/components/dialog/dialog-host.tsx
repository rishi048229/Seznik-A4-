import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { dialogs } from '@/lib/dialog';
import type { AlertRequest, DialogRequest } from '@/lib/dialog-types';

import { AlertCard } from './alert-card';
import { LoadingLayer } from './loading-view';
import { PromptCard } from './prompt-card';
import { SheetCard } from './sheet-card';
import { ToastLayer } from './toast-view';
import { DIALOG_BACKDROP, useCardStyle, useFadeStyle, useKeyboardHeight, useRetained, useSheetStyle } from './parts';

/**
 * Mounted once, after the navigator (app/_layout.tsx), so every dialog sits above every screen,
 * the preview and print screens included. It is a plain absolutely-positioned overlay, not a React
 * Native Modal: a Modal is a separate window and cannot be drawn over (or alongside) other overlays.
 */
export function DialogHost() {
  const snapshot = useSyncExternalStore(dialogs.subscribe, dialogs.getSnapshot, dialogs.getSnapshot);
  useEffect(() => dialogs.attachHost(), []);
  return (
    <>
      <DialogLayer request={snapshot.dialog} />
      <LoadingLayer state={snapshot.loading} />
      <ToastLayer toast={snapshot.toast} />
    </>
  );
}

function DialogLayer({ request }: { request: DialogRequest | null }) {
  const { shown, progress } = useRetained(request);
  const fade = useFadeStyle(progress);
  const card = useCardStyle(progress);
  const sheet = useSheetStyle(progress);
  const keyboard = useKeyboardHeight();

  const id = request?.id;
  const cancelable = request?.cancelable ?? true;
  useEffect(() => {
    if (id === undefined) return;
    // Back closes the dialog (when it may be closed) and never reaches the screen below.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cancelable) dialogs.resolve(id, { type: 'dismiss' });
      return true;
    });
    return () => sub.remove();
  }, [id, cancelable]);

  const spoken = request ? (request.kind === 'alert' ? `${request.title}. ${request.message ?? ''}` : (request.title ?? '')) : '';
  useEffect(() => {
    if (spoken) AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);

  if (!shown) return null;
  const live = request !== null;
  // An alert with three or more actions reads better as a list of choices.
  const asSheet = shown.kind === 'sheet' || (shown.kind === 'alert' && shown.layout === 'list');

  return (
    <View pointerEvents={live ? 'auto' : 'none'} style={[styles.fill, asSheet ? styles.fillSheet : styles.fillCenter, { paddingBottom: asSheet ? 0 : Math.max(24, keyboard + 12) }]}>
      <Animated.View style={[styles.backdrop, fade]}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (request?.cancelable) dialogs.resolve(request.id, { type: 'dismiss' });
          }}
        />
      </Animated.View>
      <Animated.View style={[asSheet ? styles.sheetWrap : styles.cardWrap, asSheet ? sheet : card]}>
        {shown.kind === 'alert' && shown.layout !== 'list' ? (
          <AlertCard key={shown.id} request={shown} onPress={(index) => dialogs.resolve(shown.id, { type: 'button', index })} />
        ) : null}
        {shown.kind === 'alert' && shown.layout === 'list' ? <AlertAsSheet request={shown} /> : null}
        {shown.kind === 'sheet' ? (
          <SheetCard
            key={shown.id}
            title={shown.title}
            message={shown.message}
            choices={shown.choices}
            columns={shown.columns}
            cancelLabel={shown.cancelLabel}
            onChoose={(index) => dialogs.resolve(shown.id, { type: 'choice', index })}
            onCancel={() => dialogs.resolve(shown.id, { type: 'dismiss' })}
          />
        ) : null}
        {shown.kind === 'prompt' ? (
          <PromptCard
            key={shown.id}
            request={shown}
            onSubmit={(value) => dialogs.resolve(shown.id, { type: 'text', value })}
            onCancel={() => dialogs.resolve(shown.id, { type: 'dismiss' })}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

/** `Alert.alert(title, msg, [a, b, c, cancel])`: the actions become the rows of a sheet. */
function AlertAsSheet({ request }: { request: AlertRequest }) {
  const actions = request.buttons.filter((b) => b.style !== 'cancel');
  const cancel = request.buttons.find((b) => b.style === 'cancel');
  return (
    <SheetCard
      key={request.id}
      title={request.title}
      message={request.message}
      choices={actions.map((b) => ({ index: b.index, label: b.text, destructive: b.style === 'destructive' }))}
      columns={1}
      cancelLabel={cancel?.text ?? 'Cancel'}
      onChoose={(index) => dialogs.resolve(request.id, { type: 'button', index })}
      onCancel={() => dialogs.resolve(request.id, cancel ? { type: 'button', index: cancel.index } : { type: 'dismiss' })}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
  },
  fillCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  fillSheet: {
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: DIALOG_BACKDROP,
  },
  cardWrap: {
    width: '100%',
    alignItems: 'center',
  },
  sheetWrap: {
    width: '100%',
  },
});
