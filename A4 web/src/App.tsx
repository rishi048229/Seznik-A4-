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

export const router = createBrowserRouter([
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
      ...studioRoutes,
    ],
  },
]);
