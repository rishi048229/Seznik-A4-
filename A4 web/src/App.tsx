import { Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router';

import { Layout } from '~/components/Layout';
import { RouteError } from '~/components/RouteError';
import { page } from '~/lazy';
import { studioRoutes } from '~/studio-routes';

/** Marketing pages (full-width frame) and the Studio (app-like frame). Which frame a path gets: MARKETING_PATHS in site.ts. */

const Landing = page(() => import('~/pages/site/Landing'), 'Landing');
const Features = page(() => import('~/pages/site/Features'), 'Features');
const Printers = page(() => import('~/pages/site/Printers'), 'Printers');
const Plans = page(() => import('~/pages/site/Plans'), 'Plans');
const UseCases = page(() => import('~/pages/site/UseCases'), 'UseCases');
const HowItWorks = page(() => import('~/pages/site/HowItWorks'), 'HowItWorks');
const Download = page(() => import('~/pages/site/Download'), 'Download');
const Support = page(() => import('~/pages/site/Support'), 'Support');
const About = page(() => import('~/pages/site/About'), 'About');
const Privacy = page(() => import('~/pages/site/Legal'), 'Privacy');
const Terms = page(() => import('~/pages/site/Legal'), 'Terms');
const DeleteAccount = page(() => import('~/pages/site/Legal'), 'DeleteAccount');
const UserPolicy = page(() => import('~/pages/site/Legal'), 'UserPolicy');
const Refunds = page(() => import('~/pages/site/Legal'), 'Refunds');
const ContactUs = page(() => import('~/pages/site/Legal'), 'ContactUs');

// The consent page an AI app opens to connect Seznik (MCP sign-in). Standalone, without the site's nav.
const Authorize = page(() => import('~/pages/connect/Authorize'), 'Authorize');

/** A page outside the site and Studio frames (no nav, no sidebar). */
const bare = (element: ReactNode) => <Suspense fallback={null}>{element}</Suspense>;

/**
 * Dev server only: the design labs (login, MCP + Assistant, MCP inside other AI apps, website, Studio, phone app
 * rounds 1 and 2) and the MCP App widget with mock data. They are left out of the built site, code and all.
 */
const lab = (path: string, Page: ComponentType) => ({ path, element: bare(<Page />) });
const devRoutes = import.meta.env.DEV
  ? [
      lab('/dev/mcp-widget', page(() => import('~/pages/dev/McpWidgetHarness'), 'McpWidgetHarness')),
      lab('/dev/login-lab', page(() => import('~/pages/login-lab/LoginLab'), 'LoginLab')),
      lab('/dev/login-lab/:id', page(() => import('~/pages/login-lab/LoginLab'), 'LoginLabVariant')),
      lab('/dev/mcp-lab', page(() => import('~/pages/mcp-lab/McpLab'), 'McpLab')),
      lab('/dev/mcp-lab/:id', page(() => import('~/pages/mcp-lab/McpLab'), 'McpLabVariant')),
      lab('/dev/mcp-lab/in-chat', page(() => import('~/pages/mcp-lab/in-chat/InChatLab'), 'McpInChatLab')),
      lab('/dev/mcp-lab/in-chat/:id', page(() => import('~/pages/mcp-lab/in-chat/InChatLab'), 'McpInChatVariant')),
      lab('/dev/landing-next', page(() => import('~/pages/landing-next/LandingNext'), 'LandingNext')),
      lab('/dev/site-lab', page(() => import('~/pages/site-lab/SiteLab'), 'SiteLab')),
      lab('/dev/site-lab/:id', page(() => import('~/pages/site-lab/SiteLab'), 'SiteLabVariant')),
      lab('/dev/studio-lab', page(() => import('~/pages/studio-lab/StudioLab'), 'StudioLab')),
      lab('/dev/studio-lab/:id', page(() => import('~/pages/studio-lab/StudioLab'), 'StudioLabVariant')),
      lab('/dev/icon-lab', page(() => import('~/pages/icon-lab/IconLab'), 'IconLab')),
      lab('/dev/icon-lab-2', page(() => import('~/pages/icon-lab-2/IconLab2'), 'IconLab2')),
      lab('/dev/icon-lab-3', page(() => import('~/pages/icon-lab-3/IconLab3'), 'IconLab3')),
      lab('/dev/app-lab', page(() => import('~/pages/app-lab/AppLab'), 'AppLab')),
      lab('/dev/app-lab/:id', page(() => import('~/pages/app-lab/AppLab'), 'AppLabVariant')),
      lab('/dev/app-lab-2', page(() => import('~/pages/app-lab-2/Lab2'), 'AppLab2')),
      lab('/dev/app-lab-2/:id', page(() => import('~/pages/app-lab-2/Lab2'), 'AppLab2Variant')),
    ]
  : [];

export const router = createBrowserRouter([
  {
    // A page that crashes or whose code cannot load (an open tab after a deploy) gets a friendly screen, not the
    // router's developer error page. Inside the site or Studio frame the frame stays (the inner errorElement).
    errorElement: <RouteError full />,
    children: [
      { path: '/connect/authorize', element: bare(<Authorize />) },
      ...devRoutes,
      {
        element: <Layout />,
        children: [
          {
            errorElement: <RouteError />,
            children: [
              { path: '/', element: <Landing /> },
              { path: '/features', element: <Features /> },
              { path: '/printers', element: <Printers /> },
              { path: '/plans', element: <Plans /> },
              { path: '/use-cases', element: <UseCases /> },
              { path: '/how-it-works', element: <HowItWorks /> },
              { path: '/download', element: <Download /> },
              { path: '/support', element: <Support /> },
              { path: '/about', element: <About /> },
              { path: '/privacy', element: <Privacy /> },
              { path: '/terms', element: <Terms /> },
              { path: '/delete-account', element: <DeleteAccount /> },
              { path: '/user-policy', element: <UserPolicy /> },
              { path: '/refunds', element: <Refunds /> },
              { path: '/contact', element: <ContactUs /> },
              ...studioRoutes,
            ],
          },
        ],
      },
    ],
  },
]);
