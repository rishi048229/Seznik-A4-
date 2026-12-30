import { useFocusEffect } from 'expo-router';
import { type ComponentType, type Ref, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  WebView as WebViewBase,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FadeIn } from '@/components/fade-in';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { wrapPrintHtml } from '@/lib/documents/html';
import { openPreview } from '@/lib/open-preview';

type WebViewHandle = { injectJavaScript: (script: string) => void; goBack: () => void; reload: () => void };

const WebView = WebViewBase as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebViewHandle | null> }
>;

const SHORTCUTS: {
  group: string;
  icon: AppIconName;
  items: { name: string; url: string; icon: AppIconName }[];
}[] = [
  { group: 'Search', icon: 'search', items: [
    { name: 'Google', url: 'https://www.google.com', icon: 'search' },
    { name: 'Bing', url: 'https://www.bing.com', icon: 'search' },
    { name: 'DuckDuckGo', url: 'https://duckduckgo.com', icon: 'compass' },
  ]},
  { group: 'Mail', icon: 'mail', items: [
    { name: 'Gmail', url: 'https://mail.google.com', icon: 'mail' },
    { name: 'Outlook', url: 'https://outlook.live.com', icon: 'mail-open' },
  ]},
  { group: 'Social', icon: 'globe', items: [
    { name: 'X', url: 'https://x.com', icon: 'chatbubbles' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com', icon: 'briefcase' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org', icon: 'book' },
  ]},
];

/** A per-screen secret: only the page text our own "Print" script sends back carries it (not any site's postMessage). */
function newNonce() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

/**
 * Plain HTTP is turned off for the app (no cleartext traffic), so http:// addresses are opened over
 * https://, which nearly every site serves.
 */
function normalize(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  if (/^http:\/\//i.test(trimmed)) return `https://${trimmed.slice(7)}`;
  return `https://${trimmed}`;
}

type PrintMessage = { nonce?: unknown; html?: unknown; title?: unknown };

function parseMessage(data: string): PrintMessage | null {
  try {
    const parsed: unknown = JSON.parse(data);
    return parsed && typeof parsed === 'object' ? (parsed as PrintMessage) : null;
  } catch {
    return null;
  }
}

export default function BrowserScreen() {
  const webRef = useRef<WebViewHandle>(null);
  const [input, setInput] = useState('');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [pageTitle, setPageTitle] = useState('');
  const [nonce] = useState(newNonce);

  function go(raw = input) {
    const next = normalize(raw);
    if (!next) return;
    setInput(next);
    // The same address as last time, after following links: the view sees no change, so tell the page itself.
    if (next === loadedUrl) webRef.current?.injectJavaScript(`location.href = ${JSON.stringify(next)}; true;`);
    setLoadedUrl(next);
    setFailed(false);
  }

  // The back key goes back in the page first, then leaves the screen.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (loadedUrl && canGoBack) {
          webRef.current?.goBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [loadedUrl, canGoBack])
  );

  function onMessage(event: WebViewMessageEvent) {
    const payload = parseMessage(event.nativeEvent.data);
    // Ignore messages the website itself posts: only our own print script knows the nonce.
    if (!payload || payload.nonce !== nonce || typeof payload.html !== 'string') return;
    const title = typeof payload.title === 'string' && payload.title.trim() ? payload.title.trim().slice(0, 80) : pageTitle || event.nativeEvent.url;
    openPreview({ title, kind: 'web', html: wrapPrintHtml(payload.html) });
  }

  return (
    <Screen title="Print webpage" subtitle="Open a site, then print it as A4." scroll={false} tabBar={false} backdrop="flat">
      <View style={styles.bar}>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => go()}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="Website address, e.g. seznik.in"
          placeholderTextColor={Colors.light.muted}
          style={styles.input}
        />
        <PrimaryButton label="Go" icon="arrow-forward" onPress={() => go()} style={styles.go} />
      </View>

      <View style={styles.browser}>
        {loadedUrl ? (
          <WebView
            ref={webRef}
            source={{ uri: loadedUrl }}
            onError={() => setFailed(true)}
            onLoad={() => setFailed(false)}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onNavigationStateChange={(state) => {
              setCanGoBack(state.canGoBack);
              setPageTitle(state.title && !/^https?:/i.test(state.title) ? state.title : '');
              if (state.url && /^https?:/i.test(state.url)) setInput(state.url);
            }}
            setSupportMultipleWindows={false}
            originWhitelist={['https://*']}
            onMessage={onMessage}
            style={styles.webview}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.shortcuts}>
            {SHORTCUTS.map((group, groupIndex) => (
              <FadeIn key={group.group} delay={groupIndex * 60} style={styles.group}>
                <View style={styles.groupTitle}>
                  <AppIcon name={group.icon} size={16} />
                  <ThemedText type="smallBold">{group.group}</ThemedText>
                </View>
                <View style={styles.shortcutRow}>
                  {group.items.map((item) => (
                    <AnimatedPressable key={item.name} onPress={() => go(item.url)} style={styles.shortcut}>
                      <AppIcon name={item.icon} size={18} />
                      <ThemedText type="smallBold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1}>{item.name}</ThemedText>
                    </AnimatedPressable>
                  ))}
                </View>
              </FadeIn>
            ))}
          </ScrollView>
        )}
        {loading && !failed ? (
          <View pointerEvents="none" style={styles.loading}>
            <ActivityIndicator color={Colors.light.primary} />
          </View>
        ) : null}
        {failed ? (
          <View style={styles.overlay}>
            <EmptyState icon="warning" title="Could not load" message="Check the address or your internet." />
            <PrimaryButton
              label="Try again"
              icon="refresh"
              variant="secondary"
              onPress={() => {
                setFailed(false);
                webRef.current?.reload();
              }}
            />
          </View>
        ) : null}
      </View>

      <PrimaryButton
        label={loadedUrl ? 'Print this page' : 'Open a page to print it'}
        icon="print"
        onPress={() =>
          webRef.current?.injectJavaScript(`
            (function () {
              // The page is printed on its own: its pictures and styles are found from its address.
              var page = document.documentElement.cloneNode(true);
              var base = document.createElement('base');
              base.href = document.baseURI;
              var head = page.querySelector('head');
              if (head) head.insertBefore(base, head.firstChild);
              window.ReactNativeWebView.postMessage(JSON.stringify({ nonce: ${JSON.stringify(nonce)}, title: document.title, html: page.outerHTML }));
            })();
            true;
          `)
        }
        disabled={!loadedUrl || failed}
      />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    color: Colors.light.text,
    fontSize: 16,
  },
  go: {
    minWidth: 72,
    paddingHorizontal: Spacing.three,
  },
  browser: {
    flex: 1,
    minHeight: Platform.OS === 'web' ? 420 : 280,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.card,
  },
  webview: {
    flex: 1,
    backgroundColor: Colors.light.paper,
  },
  shortcuts: {
    padding: Spacing.three,
    gap: Spacing.four,
  },
  group: {
    gap: Spacing.two,
  },
  groupTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shortcutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  shortcut: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 4,
    // Three equal columns; a short last row keeps the same tile width.
    width: '31%',
    alignItems: 'center',
    gap: 6,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  loading: {
    position: 'absolute',
    top: Spacing.three,
    alignSelf: 'center',
    padding: Spacing.two,
    borderRadius: 999,
    backgroundColor: Colors.light.card,
  },
})
);
