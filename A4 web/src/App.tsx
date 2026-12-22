import { Suspense } from 'react';
import { createBrowserRouter } from 'react-router';

import { Layout } from '~/components/Layout';
import { page } from '~/lazy';
import { studioRoutes } from '~/studio-routes';

/** Marketing pages (full-width frame) and the Studio (app-like frame). Which frame a path gets: MARKETING_PATHS in site.ts. */

const Landing = page(() => import('~/pages/site/Landing'), 'Landing');
const Features = page(() => import('~/pages/site/Features'), 'Features');
const Printers = page(() => import('~/pages/site/Printers'), 'Printers');
const UseCases = page(() => import('~/pages/site/UseCases'), 'UseCases');
const HowItWorks = page(() => import('~/pages/site/HowItWorks'), 'HowItWorks');
const Download = page(() => import('~/pages/site/Download'), 'Download');
const Support = page(() => import('~/pages/site/Support'), 'Support');
const About = page(() => import('~/pages/site/About'), 'About');
const Privacy = page(() => import('~/pages/site/Legal'), 'Privacy');
const Terms = page(() => import('~/pages/site/Legal'), 'Terms');
const DeleteAccount = page(() => import('~/pages/site/Legal'), 'DeleteAccount');

// Design lab for comparing login concepts. Outside the site layout (no nav, no sidebar); the page itself
// only renders in the dev server or with ?lab=1, so it never shows up for visitors.
const LoginLab = page(() => import('~/pages/login-lab/LoginLab'), 'LoginLab');
const LoginLabVariant = page(() => import('~/pages/login-lab/LoginLab'), 'LoginLabVariant');
// Same for the Seznik MCP + Assistant design lab.
const McpLab = page(() => import('~/pages/mcp-lab/McpLab'), 'McpLab');
const McpLabVariant = page(() => import('~/pages/mcp-lab/McpLab'), 'McpLabVariant');
// Second MCP lab: how Seznik looks inside other AI apps (Claude, Gemini, Cursor, ...).
const McpInChatLab = page(() => import('~/pages/mcp-lab/in-chat/InChatLab'), 'McpInChatLab');
const McpInChatVariant = page(() => import('~/pages/mcp-lab/in-chat/InChatLab'), 'McpInChatVariant');
// Website redesign lab: 10 full-site directions (Home, Features, Printers) to compare.
const SiteLab = page(() => import('~/pages/site-lab/SiteLab'), 'SiteLab');
const SiteLabVariant = page(() => import('~/pages/site-lab/SiteLab'), 'SiteLabVariant');
// Studio (signed-in app) redesign lab: 10 directions across Home, Create, Bills and Me.
const StudioLab = page(() => import('~/pages/studio-lab/StudioLab'), 'StudioLab');
const StudioLabVariant = page(() => import('~/pages/studio-lab/StudioLab'), 'StudioLabVariant');

// The consent page an AI app opens to connect Seznik (MCP sign-in). Standalone, without the site's nav.
const Authorize = page(() => import('~/pages/connect/Authorize'), 'Authorize');
// Dev only: the MCP App widget with mock data, so it can be checked without an AI host.
const McpWidgetHarness = import.meta.env.DEV ? page(() => import('~/pages/dev/McpWidgetHarness'), 'McpWidgetHarness') : null;

export const router = createBrowserRouter([
  { path: '/connect/authorize', element: <Suspense fallback={null}><Authorize /></Suspense> },
  ...(McpWidgetHarness ? [{ path: '/dev/mcp-widget', element: <Suspense fallback={null}><McpWidgetHarness /></Suspense> }] : []),
  { path: '/dev/login-lab', element: <Suspense fallback={null}><LoginLab /></Suspense> },
  { path: '/dev/login-lab/:id', element: <Suspense fallback={null}><LoginLabVariant /></Suspense> },
  { path: '/dev/mcp-lab', element: <Suspense fallback={null}><McpLab /></Suspense> },
  { path: '/dev/mcp-lab/:id', element: <Suspense fallback={null}><McpLabVariant /></Suspense> },
  { path: '/dev/mcp-lab/in-chat', element: <Suspense fallback={null}><McpInChatLab /></Suspense> },
  { path: '/dev/mcp-lab/in-chat/:id', element: <Suspense fallback={null}><McpInChatVariant /></Suspense> },
  { path: '/dev/site-lab', element: <Suspense fallback={null}><SiteLab /></Suspense> },
  { path: '/dev/site-lab/:id', element: <Suspense fallback={null}><SiteLabVariant /></Suspense> },
  { path: '/dev/studio-lab', element: <Suspense fallback={null}><StudioLab /></Suspense> },
  { path: '/dev/studio-lab/:id', element: <Suspense fallback={null}><StudioLabVariant /></Suspense> },
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/features', element: <Features /> },
      { path: '/printers', element: <Printers /> },
      { path: '/use-cases', element: <UseCases /> },
      { path: '/how-it-works', element: <HowItWorks /> },
      { path: '/download', element: <Download /> },
      { path: '/support', element: <Support /> },
      { path: '/about', element: <About /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '/terms', element: <Terms /> },
      { path: '/delete-account', element: <DeleteAccount /> },
      ...studioRoutes,
    ],
  },
]);
