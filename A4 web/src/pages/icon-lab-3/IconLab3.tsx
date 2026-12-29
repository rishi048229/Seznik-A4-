import { STORY_NAMES } from '@/components/icons/story';
import * as g from '@/components/icons/glyphs';
import { storyOf } from '@/components/icons/story';

import { StoryIcon } from '~/components/icons/story/StoryIcon';

/** Development page: every story icon, large and at list size, then the glyphs that are only recoloured. */
export function IconLab3() {
  const rest = Object.entries(g).filter(([, source]) => !storyOf(source));
  return (
    <main style={{ padding: 24, background: 'var(--bg)', color: 'var(--text)' }}>
      <h1>Seznik icons</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 18 }}>
        {STORY_NAMES.map((name) => (
          <button key={name} style={{ border: 0, background: 'none', color: 'inherit', display: 'grid', justifyItems: 'center', gap: 6, fontSize: 12 }}>
            <StoryIcon name={name} size={76} /><StoryIcon name={name} size={36} />{name}
          </button>
        ))}
      </div>
      <h2>Others</h2>
      <div id="rest" style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>{rest.map(([key, source]) => <span key={key} title={key}><StoryIcon source={source} size={36} /></span>)}</div>
    </main>
  );
}
