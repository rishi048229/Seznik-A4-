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

export const router = createBrowserRouter([
  { path: '/dev/login-lab', element: <Suspense fallback={null}><LoginLab /></Suspense> },
  { path: '/dev/login-lab/:id', element: <Suspense fallback={null}><LoginLabVariant /></Suspense> },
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
