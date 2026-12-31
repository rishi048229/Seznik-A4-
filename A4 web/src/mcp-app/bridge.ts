/**
 * What the Seznik widget needs from whoever hosts it. In an AI app this is the MCP Apps bridge (main.tsx,
 * @modelcontextprotocol/ext-apps); in the dev harness (/dev/mcp-widget) it is a fake with canned data.
 */
export type ToolResult = {
  /** The tool's structuredContent. */
  structured: unknown;
  isError: boolean;
  /** The tool's text content, joined (used for error messages). */
  text: string;
};

export type ToolCaller = (name: string, args: Record<string, unknown>) => Promise<ToolResult>;

export type DisplayMode = 'inline' | 'fullscreen' | 'pip';

export type WidgetHost = {
  callTool: ToolCaller;
  /** Opens a link in the person's browser through the host (iframes cannot open windows themselves). */
  openLink: (url: string) => Promise<void>;
  displayMode: DisplayMode;
  /** The host can show the widget full screen. */
  canFullscreen: boolean;
  setDisplayMode: (mode: DisplayMode) => Promise<void>;
  /** Name of the AI app, when it says (for wording like "Claude asked for…"). */
  hostName?: string;
};

/** Plain words for a failed tool call. */
export function toolErrorText(result: Pick<ToolResult, 'text'> | null, fallback = 'Seznik could not do that. Try again.'): string {
  const text = result?.text?.trim() ?? '';
  if (/plan_required|professional plan|\b402\b/i.test(text)) return 'This needs Seznik Professional. Upgrade in the Seznik app, then try again.';
  if (/unauthori[sz]ed|sign in again|\b401\b/i.test(text)) return 'Your Seznik sign-in has ended. Reconnect Seznik in this app’s connector settings.';
  if (/forbidden|scope|not allowed|\b403\b/i.test(text)) return text.length < 160 ? text : 'This connection is not allowed to do that. Change its permissions in Seznik → Connected AIs.';
  if (text && text.length < 160) return text;
  return fallback;
}
