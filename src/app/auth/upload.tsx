import { type Href, router } from 'expo-router';

import { ErrorText, useAction } from '@/components/auth-ui';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { syncController } from '@/lib/sync/manager';

/** Signed in for the first time on a phone that already has data: upload it? */
export default function UploadScreen() {
  const { busy, error, run } = useAction();
  const controller = syncController();

  return (
    <Screen title="Upload what is on this phone?" subtitle="Your bills, designs and settings can be saved to your account now." tabBar={false} back={false}>
      <ThemedText type="small" themeColor="textSecondary">
        If you skip this, only new changes are uploaded. What is already on the phone stays here and is never deleted.
      </ThemedText>
      <ErrorText message={error} />
      <PrimaryButton
        label={busy ? 'Uploading…' : 'Upload everything'}
        disabled={busy}
        onPress={() =>
          void run(async () => {
            await controller.uploadLocalAndSync();
            router.replace('/account' as Href);
          })
        }
      />
      <PrimaryButton label="Not now" variant="secondary" disabled={busy} onPress={() => router.replace('/account' as Href)} />
    </Screen>
  );
}
