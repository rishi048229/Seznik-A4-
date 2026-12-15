import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { router } from '~/App';
import './styles.css';
import './site.css';
import { startSyncIfCloud } from '~/lib/sync/status';

// Cloud mode was chosen on an earlier visit: sync in the background. Offline mode loads nothing.
startSyncIfCloud();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
