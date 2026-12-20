import { useEffect } from 'react';

import type { AuthUser } from '@/lib/sync/core/types';
import { cloudConfigured } from '~/lib/sync/config';
import { startSync, useSync } from '~/lib/sync/manager';
import { mcpMockActive } from './api';

export type McpAccount =
  | { state: 'loading' }
  | { state: 'not-configured' }
  | { state: 'signed-out' }
  | { state: 'ready'; user: AuthUser; mock: boolean };

const MOCK_USER: AuthUser = { sub: 'mock', email: 'demo@seznik.in', name: 'Seznik Demo Store', plan: 'plus' };

/** The signed-in account for the MCP pages (sign-in is the cloud-sync sign-in). */
export function useMcpAccount(): McpAccount {
  const sync = useSync();
  const mock = mcpMockActive();
  useEffect(() => {
    if (!mock) void startSync();
  }, [mock]);
  if (mock) return { state: 'ready', user: MOCK_USER, mock: true };
  if (!cloudConfigured) return { state: 'not-configured' };
  if (!sync.ready) return { state: 'loading' };
  if (sync.mode !== 'cloud' || !sync.user) return { state: 'signed-out' };
  return { state: 'ready', user: sync.user, mock: false };
}

/** "/auth?next=<this page>": sign in (or create an account), then come straight back. */
export function signInHref(path = `${window.location.pathname}${window.location.search}`) {
  return `/auth?next=${encodeURIComponent(path)}`;
}

/** Two letters for the account chip. */
export function initialsOf(user: AuthUser): string {
  const source = (user.name || user.email || user.phone || 'S').trim();
  const words = source.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : source.replace(/[^a-z0-9]/gi, '').slice(0, 2);
  return (letters || 'S').toUpperCase();
}
