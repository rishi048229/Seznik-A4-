import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { router } from '~/App';
import './styles.css';
import './site.css';
import './components/section-fonts.css';
import { recoverFromStaleChunks } from '~/lib/reload';
import { startSyncIfCloud } from '~/lib/sync/status';

// An open tab after a new deploy asks for chunks that no longer exist: reload once to get the new build.
recoverFromStaleChunks();

// Cloud mode was chosen on an earlier visit: sync in the background. Offline mode loads nothing.
startSyncIfCloud();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
