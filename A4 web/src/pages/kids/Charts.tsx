import { alphabetChartHtml, chartPageCount, type ChartInput, type ChartKind, type ChartStyle } from '@/lib/printables/kids';
import { ChoiceGrid, EditorPage, Group, Toggle, useStoredState } from '~/components/ui';
import { Stepper } from '~/pages/kids/Stepper';

const KIND_OPTIONS: { value: ChartKind; label: string; hint: string }[] = [
  { value: 'english', label: 'ABC', hint: 'A for Apple' },
  { value: 'hindi', label: 'अ आ इ', hint: 'स्वर, व्यंजन' },
  { value: 'numbers', label: '1–100', hint: 'Number grid' },
  { value: 'tables', label: 'Tables', hint: '2 to 20' },
];

const STYLE_OPTIONS: { value: ChartStyle; label: string; hint: string }[] = [
  { value: 'outline', label: 'To colour', hint: 'Hollow letters' },
  { value: 'solid', label: 'Solid', hint: 'Black letters' },
];

const TITLES: Record<ChartKind, string> = {
  english: 'ABC chart',
  hindi: 'Hindi varnamala chart',
  numbers: 'Numbers 1 to 100',
  tables: 'Multiplication tables',
};

type Settings = { kind: ChartKind; style: ChartStyle; words: boolean; from: number; to: number };

export function Charts() {
  const [settings, setSettings] = useStoredState<Settings>('kids.charts', { kind: 'english', style: 'outline', words: true, from: 2, to: 10 });
  const { kind, from, to } = settings;
  const update = (patch: Partial<Settings>) => setSettings((previous) => ({ ...previous, ...patch }));

  const input: ChartInput = settings;
  const pages = chartPageCount(input);
  const title = kind === 'tables' ? `Tables ${from} to ${to}` : TITLES[kind];

  return (
    <EditorPage
      title="Charts"
      caption="Big, bold charts for the wall or the study table. Hollow letters are ready to colour in."
      back="/kids"
      html={alphabetChartHtml(input)}
      fileName={title}
      kind="template">
      <Group title="Chart">
        <ChoiceGrid value={kind} options={KIND_OPTIONS} onChange={(value) => update({ kind: value })} />
      </Group>
      <Group title="Letters">
        <ChoiceGrid value={settings.style} options={STYLE_OPTIONS} onChange={(value) => update({ style: value })} />
        {kind === 'english' || kind === 'hindi' ? (
          <Toggle
            label={kind === 'hindi' ? 'Picture words (अ अनार, आ आम)' : 'Picture words (A for Apple)'}
            checked={settings.words}
            onChange={(words) => update({ words })}
          />
        ) : null}
      </Group>
      {kind === 'tables' ? (
        <Group title="Tables">
          <div className="row">
            <Stepper label="From" value={from} min={1} max={20} onChange={(value) => update({ from: value, to: Math.max(to, value) })} />
            <Stepper label="To" value={to} min={from} max={20} onChange={(value) => update({ to: value })} />
          </div>
          <p className="caption">Nine tables fit on a page.</p>
        </Group>
      ) : null}
      <p className="caption">{pages > 1 ? `${pages} pages` : '1 page'} · A4</p>
    </EditorPage>
  );
}
