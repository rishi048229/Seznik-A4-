import { isPaid } from '@/lib/plan';
import { useSync } from '@/lib/sync/manager';

/** Does this account have Plus? A Plus tag or lock is drawn only when this is false: nobody sees one on what they have. */
export function usePlus(): boolean {
  return isPaid(useSync().user?.plan);
}
