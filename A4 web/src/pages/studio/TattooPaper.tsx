import { Flame, Info, ShoppingBag } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { MIRROR_EXPLAINER, STENCIL_PAPER_STEPS, stencilPreset, type StencilPaperPresetId } from '@/lib/tattoos/paper-presets';
import { testStripHtml } from '@/lib/tattoos/studio-docs';
import { EditorPage, Group, Toggle, useStoredState } from '~/components/ui';
import { PresetPicker } from './tattoo-ui';
import './tattoo.css';

/**
 * Stencil paper settings: the three heat presets (remembered for every stencil print), how to load
 * thermal stencil paper, the mirror choice, and a test strip that prints at the chosen heat.
 */
export function TattooPaper() {
  const [presetId, setPresetId] = useStoredState<StencilPaperPresetId>('tattoo.preset', 'standard');
  const [mirror, setMirror] = useStoredState<boolean>('tattoo.mirror', true);
  const preset = stencilPreset(presetId);
  const html = useMemo(
    () =>
      testStripHtml({
        presetLabel: preset.label,
        density: preset.density,
        mirroredNote: mirror ? 'Printed mirrored: must read right on skin' : 'Not mirrored: must read right on skin',
      }),
    [preset, mirror]
  );
  // The website mirrors the page itself (the phone mirrors at the printer).
  const page = mirror ? html.replace('<body>', '<body><div style="transform:scaleX(-1)">').replace('</body>', '</div></body>') : html;

  return (
    <EditorPage
      eyebrow="Tattoo studio"
      title="Stencil paper & test strip"
      caption={`${preset.label} · heat ${preset.density} of 15 · thermal stencil paper mode`}
      back="/tattoos"
      html={page}
      fileName={`Stencil test strip ${preset.label}`}
      kind="tattoo"
      printOptions={{ density: preset.density, paper: 'tattoo' }}>
      <Group title="Heat for stencil paper" icon={<Flame size={18} />} hint="Used for every stencil you print from the website.">
        <PresetPicker value={presetId} onChange={setPresetId} />
        <p className="honest-note">
          <Info size={16} />
          <span>
            Seznik A4 printers take a darkness (heat) level and a stencil-paper mode, and that is what these presets set. They have no print-speed
            setting: darker heat already prints slower and hotter. Let the printer cool a minute between big stencils.
          </span>
        </p>
      </Group>
      <Group title="Mirror">
        <Toggle label="Mirror stencils for transfer" checked={mirror} onChange={setMirror} />
        <p className="caption">{MIRROR_EXPLAINER}</p>
      </Group>
      <Group title="Loading stencil paper">
        <ol className="steps">
          {STENCIL_PAPER_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <Link to="/store/tattoo-stencil-paper" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }}>
          <ShoppingBag size={16} /> Buy tattoo stencil paper
        </Link>
      </Group>
      <Group title="Test strip" hint="Prints only the top strip: cut it off and keep the rest of the sheet.">
        <p className="small">
          Transfer it on your forearm or practice skin. Fine lines should be crisp, the solid patch should not smudge, and “SEZNIK →” must read the
          right way. Too faint: pick a darker preset. Smudged: pick a lighter one.
        </p>
      </Group>
    </EditorPage>
  );
}
