import { type ComponentType, type Ref, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  WebView as WebViewBase,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

type WebViewHandle = { injectJavaScript: (script: string) => void };

const WebView = WebViewBase as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebViewHandle | null> }
>;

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

export default function BrowserScreen() {
  const webRef = useRef<WebViewHandle>(null);
  const [input, setInput] = useState('https://');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failed, setFailed] = useState(false);

  function normalize(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }

  function go(raw = input) {
    const next = normalize(raw);
    if (!next) return;
    setInput(next);
    setLoadedUrl(next);
    setFailed(false);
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
          placeholder="URL"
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
            setSupportMultipleWindows={false}
            originWhitelist={['*']}
            onMessage={(event: WebViewMessageEvent) => {
              openPreview({
                title: loadedUrl,
                kind: 'web',
                html: wrapPrintHtml(event.nativeEvent.data),
              });
            }}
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
                      <ThemedText type="smallBold">{item.name}</ThemedText>
                    </AnimatedPressable>
                  ))}
                </View>
              </FadeIn>
            ))}
          </ScrollView>
        )}
        {failed ? (
          <View style={styles.overlay}>
            <EmptyState icon="warning" title="Could not load" message="Check the address or your internet." />
          </View>
        ) : null}
      </View>

      <PrimaryButton
        label="Print this page"
        icon="print"
        onPress={() =>
          webRef.current?.injectJavaScript(`
            window.ReactNativeWebView.postMessage(document.documentElement.outerHTML);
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
    minHeight: 52,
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
    paddingHorizontal: 16,
    minWidth: 96,
    alignItems: 'center',
    gap: 6,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.light.card,
    justifyContent: 'center',
    padding: Spacing.three,
  },
})
);
