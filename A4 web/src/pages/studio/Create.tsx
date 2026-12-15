import { CreateGrid } from '~/components/studio/CreateSheet';
import { PageHead } from '~/components/ui';

/** The + menu as a page (the app opens it as a sheet from the tab bar; so does the web, from the + button). */
export function Create() {
  return (
    <div className="create-page">
      <PageHead eyebrow="Create" title="What are we printing?" caption="Everything the printer can start from, most used first." />
      <CreateGrid />
    </div>
  );
}
