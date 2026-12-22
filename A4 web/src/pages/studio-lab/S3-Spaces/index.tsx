import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { BillsScreen } from './Bills';
import { CreateScreen } from './Create';
import { HomeScreen } from './Home';
import { MeScreen } from './Me';
import { Shell, useSpace } from './parts';
import './s3.css';

export const meta: StudioVariantMeta = {
  id: 's3',
  name: 'Spaces',
  idea: 'Colour-coded spaces in the top bar: Business, Office, Personal, Kids and Study. The whole studio tints to the space you are in, and each space has its own home.',
};

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  // Bills live in the Business space.
  const [space, setSpace] = useSpace(page === 'bills' ? 'business' : undefined);

  const pickSpace = (s: typeof space) => {
    setSpace(s);
    if (page === 'bills' || page === 'me') onNavigate('home');
  };

  return (
    <Shell page={page} onNavigate={onNavigate} space={space} onSpace={pickSpace}>
      {page === 'home' ? (
        <HomeScreen space={space} onSpace={setSpace} onNavigate={onNavigate} />
      ) : page === 'create' ? (
        <CreateScreen space={space} onNavigate={onNavigate} />
      ) : page === 'bills' ? (
        <BillsScreen />
      ) : (
        <MeScreen />
      )}
    </Shell>
  );
}
