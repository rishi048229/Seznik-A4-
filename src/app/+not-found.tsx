import { router } from 'expo-router';

import { EmptyState } from '@/components/empty-state';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';

/** An old or mistyped link: say so and offer the way home. */
export default function NotFoundScreen() {
  return (
    <Screen title="Page not found" tabBar={false}>
      <EmptyState icon="search" title="This page is not in the app" message="The link may be old. Everything is one tap away from Home." />
      <PrimaryButton label="Go to Home" icon="home" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
