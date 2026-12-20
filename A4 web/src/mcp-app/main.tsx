/**
 * Entry of the Seznik MCP App (built by `npm run build:mcp-app` into ONE self-contained HTML file,
 * backend/server/mcp-app/workspace.html, which the MCP server serves as its ui:// resource).
 *
 * The AI app (host) loads it in a sandboxed iframe and talks to it over postMessage (MCP Apps, SEP-1865):
 * it sends the tool's result, and the widget calls Seznik's tools back through the host.
 */
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { applyDocumentTheme, type McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import { useApp, useHostStyles } from '@modelcontextprotocol/ext-apps/react';

import type { DisplayMode, ToolResult, WidgetHost } from './bridge';
import { SeznikWidget, viewOf, type WidgetView } from './SeznikWidget';

type Content = { type: string; text?: string }[] | undefined;

const textOf = (content: Content) =>
  (content ?? [])
    .filter((c) => c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text)
    .join('\n');

function App() {
  const [view, setView] = useState<WidgetView>({ kind: 'waiting' });
  const [context, setContext] = useState<McpUiHostContext | undefined>(undefined);

  const { app, error } = useApp({
    appInfo: { name: 'Seznik', version: '1.0.0' },
    capabilities: { availableDisplayModes: ['inline', 'fullscreen'] },
    onAppCreated: (created) => {
      created.addEventListener('toolresult', (result) => {
        setView(viewOf(result.structuredContent, result.isError === true, textOf(result.content as Content)));
      });
      created.addEventListener('toolcancelled', () => {
        setView((v) => (v.kind === 'waiting' ? { kind: 'error', text: 'The request was cancelled before Seznik answered.' } : v));
      });
      created.addEventListener('hostcontextchanged', (changed) => {
        setContext((prev) => ({ ...prev, ...changed }));
        if (changed.theme) applyDocumentTheme(changed.theme);
      });
    },
  });

  // Host colours, fonts and light/dark (applied to <html> as CSS variables; widget.css reads them).
  useHostStyles(app, app?.getHostContext());
  useEffect(() => {
    if (!app) return;
    const initial = app.getHostContext();
    if (initial) {
      setContext((prev) => ({ ...initial, ...prev }));
      if (initial.theme) applyDocumentTheme(initial.theme);
    }
  }, [app]);

  const host = useMemo<WidgetHost | null>(() => {
    if (!app) return null;
    const modes = context?.availableDisplayModes ?? [];
    return {
      callTool: async (name, args): Promise<ToolResult> => {
        const result = await app.callServerTool({ name, arguments: args });
        return { structured: result.structuredContent, isError: result.isError === true, text: textOf(result.content as Content) };
      },
      openLink: async (url) => {
        const res = await app.openLink({ url });
        if (res?.isError) throw new Error('The app did not open the link');
      },
      displayMode: (context?.displayMode as DisplayMode | undefined) ?? 'inline',
      canFullscreen: modes.includes('fullscreen'),
      setDisplayMode: async (mode) => {
        const res = await app.requestDisplayMode({ mode });
        setContext((prev) => ({ ...prev, displayMode: res.mode }));
      },
      hostName: app.getHostVersion()?.name,
    };
  }, [app, context?.availableDisplayModes, context?.displayMode]);

  if (error) {
    return (
      <div className="szw" data-layout="inline">
        <div className="szw-card">
          <div className="szw-note szw-note-bad">Seznik could not connect to this app ({error.message}).</div>
        </div>
      </div>
    );
  }
  if (!host) return <SeznikWidget view={{ kind: 'waiting' }} host={OFFLINE_HOST} />;
  return <SeznikWidget view={view} host={host} />;
}

/** Used only for the first frame, before the host has answered. */
const OFFLINE_HOST: WidgetHost = {
  callTool: () => new Promise(() => undefined),
  openLink: async () => undefined,
  displayMode: 'inline',
  canFullscreen: false,
  setDisplayMode: async () => undefined,
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
