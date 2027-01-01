import { type Href, router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';

import { AiConnectStage } from '@/components/ai-connect-stage';
import { AiMark } from '@/components/ai-mark';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Sketch } from '@/components/canvas/thumb';
import { FadeIn } from '@/components/fade-in';
import { GlassCard } from '@/components/glass-card';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { AI_PROMPTS, AI_TIPS } from '@/lib/ai-guide';
import { attempt } from '@/lib/attempt';
import { loadBills } from '@/lib/bills/store';
import { printDesign } from '@/lib/canvas/export';
import { DEFAULT_EXPORT } from '@/lib/canvas/html';
import { loadDoc, loadIndex } from '@/lib/canvas/store';
import type { DesignCreator, DocSummary } from '@/lib/canvas/types';
import { copyText } from '@/lib/clipboard';
import { confirm, showError, toast, withLoading } from '@/lib/dialog';
import { listConnections, mcpServerUrl, revokeConnection, siteUrl, whenText, type McpConnection } from '@/lib/mcp/phone-client';
import { planAllows } from '@/lib/plan';
import { useSync } from '@/lib/sync/manager';

/**
 * "Connect an AI" (Plus only; a free account sees just what Plus adds): people ask the AI app they already have (Claude, ChatGPT...) to make a notice, letter or
 * worksheet; the Seznik connector (the MCP server, backend/server/mcp) saves it to their account and it shows up
 * here, ready to print. Steps checked against the apps' help pages on 2026-12-22:
 *   Claude   https://support.claude.com/en/articles/11175166 (Free plan: one custom connector; add on web or desktop)
 *   ChatGPT  https://help.openai.com/en/articles/12584461 (Business / Enterprise / Edu, on chatgpt.com, web only)
 *   Gemini   https://support.google.com/gemini/answer/17209137 (custom apps: US only, 18+, personal accounts)
 */

type AppId = 'claude' | 'chatgpt' | 'gemini' | 'computer';

const APPS: { id: AppId; label: string }[] = [
  { id: 'claude', label: 'Claude' },
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'computer', label: 'Computer' },
];

const LINKS = {
  claudeConnectors: 'https://claude.ai/customize/connectors',
  claudeHelp: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
  claudeChat: 'https://claude.ai/new',
  chatgptPlugins: 'https://chatgpt.com/plugins',
  chatgptHelp: 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt',
  geminiHelp: 'https://support.google.com/gemini/answer/17209137',
};

type Made = { id: string; title: string; by: string; at: number; type: 'design' | 'bill'; summary?: DocSummary };

/** Designs and bills an AI connection made, newest first. */
async function madeByAi(): Promise<Made[]> {
  const [index, bills] = await Promise.all([loadIndex(), loadBills()]);
  const designs = index
    .filter((d) => d.createdBy?.kind === 'ai')
    .map((d): Made => ({ id: d.id, title: d.name || 'Document', by: d.createdBy!.name, at: d.createdBy!.at || d.updatedAt, type: 'design', summary: d }));
  const madeBills = bills
    .map((b) => ({ b, by: (b as unknown as { createdBy?: DesignCreator }).createdBy }))
    .filter((x) => x.by?.kind === 'ai')
    .map(({ b, by }): Made => ({ id: b.id, title: `Bill ${b.number}${b.customer?.name ? ` · ${b.customer.name}` : ''}`, by: by!.name, at: by!.at || b.updatedAt, type: 'bill' }));
  return [...designs, ...madeBills].sort((a, b) => b.at - a.at).slice(0, 50);
}

async function copy(text: string, what: string) {
  const how = await copyText(text);
  if (how === 'copied') toast({ message: `${what} copied`, tone: 'success' });
  else if (how === 'failed') toast({ message: 'Could not copy. Long-press the text to copy it.', tone: 'danger' });
}

function open(url: string) {
  void Linking.openURL(url).catch(() => toast({ message: 'Could not open the browser.', tone: 'danger' }));
}

export default function UseWithAiScreen() {
  const sync = useSync();
  const plus = planAllows(sync.user?.plan, 'connect_ai');
  const lastSyncAt = sync.sync.lastSyncAt;
  const [app, setApp] = useState<AppId>('claude');
  const [made, setMade] = useState<Made[] | null>(null);
  const [conns, setConns] = useState<{ list: McpConnection[] | null; error: string | null }>({ list: null, error: null });
  const address = mcpServerUrl() ?? '';

  const loadConnections = useCallback(async () => {
    const r = await attempt(listConnections);
    if (r.ok) setConns({ list: r.value.connections, error: null });
    else setConns((c) => ({ list: c.list, error: r.error instanceof Error ? r.error.message : 'Could not load your AI connections.' }));
  }, []);

  // Fresh lists whenever the screen shows, and again after each sync (a document an AI just made arrives here).
  useFocusEffect(
    useCallback(() => {
      void madeByAi().then(setMade, () => setMade([]));
      if (plus) void loadConnections();
      // lastSyncAt is a trigger only: each finished sync may have brought a new document.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [plus, loadConnections, lastSyncAt]),
  );

  async function remove(c: McpConnection) {
    const yes = await confirm({
      title: `Remove ${c.name}?`,
      message: `${c.name} will no longer be able to make or print documents with your Seznik account. You can connect it again any time.`,
      confirmLabel: 'Remove',
      cancelLabel: 'Keep',
      tone: 'danger',
    });
    if (!yes) return;
    const r = await attempt(() => revokeConnection(c.id));
    if (!r.ok) {
      showError('Could not remove it', r.error);
      return;
    }
    setConns((s) => ({ ...s, list: (s.list ?? []).filter((x) => x.id !== c.id) }));
    toast({ message: `${c.name} removed`, tone: 'success' });
  }

  async function preview(item: Made) {
    if (item.type === 'bill') {
      router.push(`/bills/${encodeURIComponent(item.id)}` as Href);
      return;
    }
    const r = await attempt(() =>
      withLoading('Preparing the pages…', async () => {
        const doc = await loadDoc(item.id);
        if (doc) await printDesign(doc, DEFAULT_EXPORT);
        return Boolean(doc);
      }),
    );
    if (!r.ok) showError('Could not prepare the print', r.error);
    else if (!r.value) toast({ message: 'This document is not on this phone yet. Open Storage & sync and tap Sync now.', tone: 'danger' });
  }

  const openItem = (item: Made) =>
    router.push((item.type === 'bill' ? `/bills/${encodeURIComponent(item.id)}` : `/canvas/editor?id=${encodeURIComponent(item.id)}`) as Href);

  if (!plus) {
    return (
      <Screen title="Connect an AI" eyebrow="Seznik Professional" tabBar={false}>
        <Panel icon="star" title="Part of Seznik Professional" body="With Professional, Claude or ChatGPT can make and print documents through your account.">
          <PrimaryButton label="See Professional" icon="star" onPress={() => router.replace('/plus' as Href)} />
        </Panel>
        <AiConnectStage id="claude" />
        <Ask />
      </Screen>
    );
  }

  return (
    <Screen title="Connect an AI" tabBar={false}>
      <FadeIn delay={20}>
        <GlassCard tint="green" radius={28} style={styles.hero}>
          <AppIcon name="sparkles" size={30} color={Colors.light.onPrimary} />
          <ThemedText type="subheading" style={styles.onGreen}>
            Ask Claude or ChatGPT for a notice, letter or worksheet. It appears here, ready to print.
          </ThemedText>
          <ThemedText type="small" style={styles.onGreenSoft}>
            Connect Seznik once in your AI app. No keys, no codes: you just sign in to Seznik and press Allow.
          </ThemedText>
        </GlassCard>
      </FadeIn>

      <Section title="Connect your AI app" caption="Pick the app you use.">
        <View style={styles.tabs}>
          {APPS.map((a) => (
            <Pressable key={a.id} accessibilityRole="tab" accessibilityState={{ selected: app === a.id }} onPress={() => setApp(a.id)} style={[styles.tab, app === a.id && styles.tabPicked]}>
              {a.id === 'computer' ? <AppIcon name="desktop-outline" size={26} color={Colors.light.text} /> : <AiMark id={a.id} size={26} />}
              <ThemedText type="smallBold" numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {a.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
        {app === 'claude' || app === 'chatgpt' ? <AiConnectStage key={app} id={app} /> : null}
        {app === 'claude' ? <ClaudeSteps address={address} /> : app === 'chatgpt' ? <ChatGptSteps address={address} /> : app === 'gemini' ? <GeminiNote /> : <ComputerSteps address={address} />}
      </Section>

      <Ask />

      <Section title="Made for you" caption="Newest first. Open to edit in Canvas, or preview and print.">
        {made === null ? (
          <ActivityIndicator color={Colors.light.primaryInk} />
        ) : made.length === 0 ? (
          <GlassCard radius={20} tint="solid" style={styles.empty}>
            <AppIcon name="document-text-outline" size={28} color={Colors.light.textSecondary} />
            <ThemedText type="smallBold">Nothing yet</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              When your AI app makes a document with Seznik, it shows up here within a few seconds.
            </ThemedText>
          </GlassCard>
        ) : (
          made.map((item) => (
            <GlassCard key={`${item.type}:${item.id}`} radius={20} tint="solid" style={styles.made}>
              <View style={styles.madeHead}>
                {item.summary ? (
                  <View style={styles.thumb}>
                    <Sketch boxes={item.summary.sketch} bg={item.summary.bg} w={item.summary.w} h={item.summary.h} width={Math.min(44, 60 * (item.summary.w / item.summary.h))} />
                  </View>
                ) : (
                  <View style={styles.thumb}>
                    <AppIcon name="receipt" size={22} color={Colors.light.primaryInk} />
                  </View>
                )}
                <View style={styles.flex}>
                  <ThemedText type="smallBold" numberOfLines={2}>
                    {item.title}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    by {item.by} · {whenText(item.at)}
                    {item.summary && item.summary.pageCount > 1 ? ` · ${item.summary.pageCount} pages` : ''}
                  </ThemedText>
                </View>
              </View>
              <View style={styles.row}>
                {item.type === 'bill' ? null : <PrimaryButton label="Open" icon="create-outline" variant="secondary" compact onPress={() => openItem(item)} style={styles.flex} />}
                <PrimaryButton label={item.type === 'bill' ? 'Open to print' : 'Preview & print'} icon="print" compact onPress={() => void preview(item)} style={styles.flex} />
              </View>
            </GlassCard>
          ))
        )}
      </Section>

      <Section title="Connected apps" caption="AI apps that can use your Seznik account. Remove one to stop it at once.">
          {conns.list === null && !conns.error ? (
            <ActivityIndicator color={Colors.light.primaryInk} />
          ) : (
            <>
              {conns.error ? (
                <GlassCard radius={20} tint="solid" style={styles.empty}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {conns.error}
                  </ThemedText>
                  <PrimaryButton label="Try again" icon="refresh" variant="secondary" onPress={() => void loadConnections()} />
                </GlassCard>
              ) : null}
              {conns.list && conns.list.length === 0 && !conns.error ? (
                <ThemedText type="small" themeColor="textSecondary">
                  No AI app is connected yet. Follow the steps above, then come back here.
                </ThemedText>
              ) : null}
              {(conns.list ?? []).map((c) => (
                <GlassCard key={c.id} radius={20} tint="solid" style={styles.conn}>
                  <View style={styles.connIcon}>
                    <StoryIcon name={c.kind === 'key' ? 'key' : 'link'} size={34} />
                  </View>
                  <View style={styles.flex}>
                    <ThemedText type="smallBold">{c.name}</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {c.kind === 'key' ? `Key ${c.keyPreview ?? ''} · ` : ''}last used {whenText(c.lastUsedAt)}
                    </ThemedText>
                  </View>
                  <PrimaryButton label="Remove" variant="danger" onPress={() => void remove(c)} />
                </GlassCard>
              ))}
            </>
          )}
      </Section>
    </Screen>
  );
}

/** Requests to copy, by the kind of work (the same list as the website). */
function Ask() {
  const [id, setId] = useState(AI_PROMPTS[0].id);
  const group = AI_PROMPTS.find((g) => g.id === id) ?? AI_PROMPTS[0];
  return (
    <Section title="What to ask" caption="Tap one to copy it, then paste it in your AI app.">
      <View style={styles.kinds}>
        {AI_PROMPTS.map((g) => (
          <Pressable key={g.id} accessibilityRole="tab" accessibilityState={{ selected: id === g.id }} onPress={() => setId(g.id)} style={[styles.kind, id === g.id && styles.tabOn]}>
            <ThemedText type="smallBold" maxFontSizeMultiplier={1.2} style={id === g.id ? styles.tabTextOn : undefined}>
              {g.title}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      {group.prompts.map((p) => (
        <Pressable key={p.ask} accessibilityRole="button" accessibilityHint="Copies this request" onPress={() => void copy(p.ask, 'Request')} style={styles.example}>
          <View style={styles.flex}>
            <ThemedText type="small">{p.ask}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              You get: {p.get}
            </ThemedText>
          </View>
          <AppIcon name="copy-outline" size={20} color={Colors.light.primaryInk} />
        </Pressable>
      ))}
      {AI_TIPS.map((t) => (
        <ThemedText key={t} type="caption" themeColor="textSecondary">
          • {t}
        </ThemedText>
      ))}
    </Section>
  );
}

// ---- per-app steps ------------------------------------------------------------------------------

function AddressBox({ address }: { address: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Seznik address" accessibilityHint="Copies it" onPress={() => void copy(address, 'Seznik address')} style={styles.address}>
      <ThemedText type="code" selectable numberOfLines={2} style={styles.flex}>
        {address || 'Not available in this build'}
      </ThemedText>
    </Pressable>
  );
}

function Step({ n, title, children }: { n: number; title: string; children?: ReactNode }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNum}>
        <ThemedText type="smallBold" style={styles.stepNumText}>
          {n}
        </ThemedText>
      </View>
      <View style={styles.stepBody}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {children}
      </View>
    </View>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="caption" themeColor="textSecondary">
      {children}
    </ThemedText>
  );
}

function ClaudeSteps({ address }: { address: string }) {
  return (
    <GlassCard radius={22} tint="solid" style={styles.card}>
      <Note>Works on Claude’s free plan (one custom connector). Add it once on claude.ai in a browser or the Claude desktop app; the Claude phone app then uses it too.</Note>
      <Step n={1} title="Copy the Seznik address">
        <AddressBox address={address} />
        <PrimaryButton label="Copy address" icon="copy" onPress={() => void copy(address, 'Seznik address')} disabled={!address} />
      </Step>
      <Step n={2} title="Open Claude’s connector settings">
        <PrimaryButton label="Open settings" icon="open-outline" variant="secondary" onPress={() => open(LINKS.claudeConnectors)} />
        <Note>Sign in to Claude if it asks.</Note>
      </Step>
      <Step n={3} title="Add custom connector → paste → Connect">
        <Note>Tap Add, then Add custom connector. Paste the address, tap Continue and Add, then Connect. Sign in to Seznik and press Allow.</Note>
      </Step>
      <Step n={4} title="Now ask in the Claude app">
        <Note>In a chat, tap + → Connectors and make sure Seznik is on. Then ask, for example “Make a notice…”.</Note>
        <PrimaryButton label="Open Claude" icon="chatbubbles" variant="secondary" onPress={() => open(LINKS.claudeChat)} />
      </Step>
      <Pressable accessibilityRole="link" onPress={() => open(LINKS.claudeHelp)}>
        <ThemedText type="linkPrimary">Claude’s help page on custom connectors</ThemedText>
      </Pressable>
    </GlassCard>
  );
}

function ChatGptSteps({ address }: { address: string }) {
  return (
    <GlassCard radius={22} tint="solid" style={styles.card}>
      <View style={styles.warn}>
        <AppIcon name="information-circle" size={20} color={Colors.light.primaryInk} />
        <ThemedText type="small" style={styles.flex}>
          ChatGPT lets you add your own connector only on paid plans: OpenAI lists Business, Enterprise and Edu (Plus and Pro may not have it yet). It is set up on chatgpt.com in a computer browser, not in the phone app. On the free plan, use Claude instead.
        </ThemedText>
      </View>
      <Step n={1} title="Copy the Seznik address">
        <AddressBox address={address} />
        <PrimaryButton label="Copy address" icon="copy" onPress={() => void copy(address, 'Seznik address')} disabled={!address} />
      </Step>
      <Step n={2} title="Open Plugins on chatgpt.com">
        <PrimaryButton label="Open plugins" icon="open-outline" variant="secondary" onPress={() => open(LINKS.chatgptPlugins)} />
        <Note>On Business plans only an admin or owner can add it.</Note>
      </Step>
      <Step n={3} title="Add custom MCP server">
        <Note>Tap +, then Add custom MCP server. Name: Seznik. Paste the address, choose OAuth, tick the warning, Create, then Install. Sign in to Seznik and press Allow.</Note>
      </Step>
      <Step n={4} title="Ask in a chat">
        <Note>Type @ and pick Seznik, then ask. Pick it again for each new request.</Note>
      </Step>
      <Pressable accessibilityRole="link" onPress={() => open(LINKS.chatgptHelp)}>
        <ThemedText type="linkPrimary">OpenAI’s help page on custom MCP servers</ThemedText>
      </Pressable>
    </GlassCard>
  );
}

function GeminiNote() {
  return (
    <GlassCard radius={22} tint="solid" style={styles.card}>
      <View style={styles.warn}>
        <AppIcon name="information-circle" size={20} color={Colors.light.primaryInk} />
        <ThemedText type="small" style={styles.flex}>
          The Gemini app cannot add Seznik in India yet: Google offers custom apps in Gemini only in the US for now. Use Claude on your phone, or Gemini CLI on a computer (see Computer).
        </ThemedText>
      </View>
      <Pressable accessibilityRole="link" onPress={() => open(LINKS.geminiHelp)}>
        <ThemedText type="linkPrimary">Google’s help page on custom apps in Gemini</ThemedText>
      </Pressable>
    </GlassCard>
  );
}

function ComputerSteps({ address }: { address: string }) {
  const prompt = `Connect Seznik A4 to this AI. Fetch ${siteUrl()}/mcp.md and follow it.`;
  return (
    <GlassCard radius={22} tint="solid" style={styles.card}>
      <Note>For AI tools on a computer: Cursor, Claude Code, Gemini CLI and others. Paste this prompt into the tool and it sets Seznik up itself.</Note>
      <View style={styles.address}>
        <ThemedText type="code" selectable style={styles.flex}>
          {prompt}
        </ThemedText>
      </View>
      <PrimaryButton label="Copy setup prompt" icon="copy" onPress={() => void copy(prompt, 'Setup prompt')} />
      <PrimaryButton label="Copy address" icon="link" variant="secondary" onPress={() => void copy(address, 'Seznik address')} disabled={!address} />
      <Pressable accessibilityRole="link" onPress={() => open(`${siteUrl()}/account/ai`)}>
        <ThemedText type="linkPrimary">Setup page on the Seznik website</ThemedText>
      </Pressable>
    </GlassCard>
  );
}

// ---- layout ---------------------------------------------------------------------------------------

function Section({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="heading">{title}</ThemedText>
      {caption ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {caption}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

function Panel({ icon, title, body, children }: { icon: AppIconName; title: string; body: string; children?: ReactNode }) {
  return (
    <GlassCard radius={24} tint="solid" style={styles.panel}>
      <AppIcon name={icon} size={28} color={Colors.light.primaryInk} />
      <ThemedText type="subheading">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {body}
      </ThemedText>
      {children}
    </GlassCard>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    hero: { padding: Spacing.three, gap: 10 },
    onGreen: { color: Colors.light.onPrimary },
    onGreenSoft: { color: Colors.light.onPrimarySoft },
    panel: { padding: Spacing.three, gap: 10 },
    section: { gap: 10, marginTop: Spacing.two },
    flex: { flex: 1 },
    row: { flexDirection: 'row', gap: Spacing.two },
    tabs: { flexDirection: 'row', gap: 6 },
    kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    kind: { minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    tab: { flexGrow: 1, flexBasis: 0, gap: 5, paddingHorizontal: 4, minHeight: 70, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    tabPicked: { borderColor: Colors.light.primarySolid, borderWidth: 2 },
    tabOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    tabTextOn: { color: Colors.light.onPrimary },
    card: { padding: Spacing.three, gap: 14 },
    step: { flexDirection: 'row', gap: 12 },
    stepNum: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.light.primarySolid, alignItems: 'center', justifyContent: 'center' },
    stepNumText: { color: Colors.light.onPrimary },
    stepBody: { flex: 1, gap: 8 },
    address: { flexDirection: 'row', padding: 12, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.background },
    warn: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    example: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 52, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    empty: { padding: Spacing.three, gap: 8, alignItems: 'flex-start' },
    made: { padding: 14, gap: 12 },
    madeHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    thumb: { width: 48, height: 60, alignItems: 'center', justifyContent: 'center' },
    conn: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
    connIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', },
  }),
);
