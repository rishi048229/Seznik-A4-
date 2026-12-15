import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer, Shuffle } from 'lucide-react';
import { Navigate, useParams } from 'react-router';

import { T, sheetHtml, type Values } from '@/lib/printables/sheet';
import { defaultValues, findTool, toolDocTitle, type Field, type ToolDef, type ToolGroup } from '@/lib/tools/registry';
import { A4Preview } from '~/components/A4Preview';
import { ChoiceGrid, Group, PageHead, PrintBar, Segmented, TextField, Toggle } from '~/components/ui';
import { loadToolValues, noteToolUsed, saveToolValues } from '~/lib/toolStore';
import { Stepper } from '~/pages/kids/Stepper';

import '~/pages/kids/kids.css';
import './tools.css';

const EYEBROW: Record<ToolGroup, string> = { kids: 'Kids corner', study: 'Study' };

/** The pages of a tool, or a single page that says what went wrong, so a bad input never breaks the screen. */
function pagesOf(tool: ToolDef, values: Values): string[] {
  try {
    const pages = tool.generate?.(values) ?? [];
    if (pages.length > 0) return pages;
    return [T('Nothing to print yet', 105, 148, 6, { anchor: 'middle', weight: 600 })];
  } catch (error) {
    console.warn(`[tool:${tool.id}]`, error);
    return [T('Could not make this sheet', 105, 140, 6, { anchor: 'middle', weight: 700 }) + T('Change an option and try again.', 105, 150, 4, { anchor: 'middle' })];
  }
}

const newSeed = () => Math.floor(Math.random() * 900000) + 1;

/** Defaults, then what the person last used (only for options the tool still has), then a fresh seed. */
function initialValues(tool: ToolDef): Values {
  const values: Values = { ...defaultValues(tool) };
  const saved = loadToolValues(tool.id);
  if (saved) {
    for (const field of tool.fields) {
      const value = saved[field.key];
      if (value !== undefined && typeof value === typeof field.default) values[field.key] = value;
    }
  }
  if (tool.random) values.seed = newSeed();
  return values;
}

/** /kids/:id and /study/:id: the form on the left, the sheet on the right. */
export function KidsTool() {
  return <ToolRoute group="kids" />;
}

export function StudyTool() {
  return <ToolRoute group="study" />;
}

function ToolRoute({ group }: { group: ToolGroup }) {
  const { id } = useParams();
  const tool = findTool(group, id);
  if (!tool) return <Navigate to={`/${group}`} replace />;
  // A link-only tool (paper, colouring, stickers, charts) lives on its own page.
  if (tool.href) return <Navigate to={tool.href} replace />;
  return <ToolEditor key={tool.id} tool={tool} />;
}

function ToolEditor({ tool }: { tool: ToolDef }) {
  const [values, setValues] = useState<Values>(() => initialValues(tool));
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => saveToolValues(tool.id, values), 400);
    return () => clearTimeout(timer);
  }, [tool.id, values]);

  const deferred = useDeferredValue(values);
  const pages = useMemo(() => pagesOf(tool, deferred), [tool, deferred]);
  const shown = Math.min(page, pages.length - 1);
  const html = useMemo(() => sheetHtml(pages), [pages]);
  const pageHtml = useMemo(() => sheetHtml([pages[shown]]), [pages, shown]);

  const set = (key: string, value: string | number | boolean) => setValues((current) => ({ ...current, [key]: value }));
  const visible = tool.fields.filter((field) => !field.when || field.when(values));

  return (
    <>
      <PageHead title={tool.title} caption={tool.hint} back={`/${tool.group}`} eyebrow={EYEBROW[tool.group]} />
      <div className="editor">
        <div className="editor-form fade-in">
          {tool.random ? (
            <button type="button" className="card tool-shuffle" onClick={() => set('seed', newSeed())}>
              <Shuffle size={20} />
              <span className="grow">
                <b className="small">New problems</b>
                <br />
                <span className="caption">Shuffle for a different sheet, then print.</span>
              </span>
            </button>
          ) : null}
          {visible.length > 0 ? (
            <Group title="Options">
              {visible.map((field) => (
                <FieldControl key={field.key} field={field} value={values[field.key]} onChange={(value) => set(field.key, value)} />
              ))}
            </Group>
          ) : (
            <Group>
              <p className="muted small">This sheet has nothing to set. Print it as it is.</p>
            </Group>
          )}
        </div>

        <div className="editor-preview fade-in" id="preview">
          <div className="preview-head">
            <span className="preview-dot" aria-hidden />
            <b>Preview</b>
            <span className="caption">What prints is what you see</span>
          </div>
          <PrintBar html={html} name={toolDocTitle(tool, values)} kind="template" onPrint={() => noteToolUsed(tool.group, tool.id)} />
          {pages.length > 1 ? (
            <div className="tool-pager" role="group" aria-label="Pages">
              <button type="button" className="icon-btn" aria-label="Previous page" disabled={shown === 0} onClick={() => setPage(shown - 1)}>
                <ChevronLeft size={18} />
              </button>
              <span className="small">
                Page <b>{shown + 1}</b> of {pages.length}
              </span>
              <button type="button" className="icon-btn" aria-label="Next page" disabled={shown >= pages.length - 1} onClick={() => setPage(shown + 1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          ) : null}
          <A4Preview html={pageHtml} />
          <p className="caption tool-note">
            {pages.length > 1 ? `${pages.length} pages` : '1 page'} · A4, true to size
          </p>
        </div>
      </div>
      <a href="#preview" className="btn btn-primary jump-preview">
        <Printer size={18} /> Preview & print
      </a>
    </>
  );
}

function FieldControl({ field, value, onChange }: { field: Field; value: string | number | boolean; onChange: (value: string | number | boolean) => void }) {
  switch (field.type) {
    case 'toggle':
      return (
        <div title={field.hint}>
          <Toggle label={field.label} checked={Boolean(value)} onChange={onChange} />
          {field.hint ? <p className="caption tool-field-hint">{field.hint}</p> : null}
        </div>
      );
    case 'choice': {
      const flat = field.options.every((option) => !option.hint) && field.options.length <= 4 && field.options.reduce((sum, option) => sum + option.label.length, 0) <= 30 && field.columns !== 1;
      return flat ? (
        <Segmented<string> label={field.label} value={String(value)} options={field.options.map((o) => ({ value: o.value, label: o.label }))} onChange={onChange} />
      ) : (
        <ChoiceGrid<string> label={field.label} value={String(value)} options={field.options} onChange={onChange} />
      );
    }
    case 'number': {
      const step = field.step ?? 1;
      return step === 1 ? (
        <>
          <Stepper label={field.label} value={Number(value)} min={field.min} max={field.max} onChange={onChange} />
          {field.note ? <p className="caption tool-field-hint">{field.note}</p> : null}
        </>
      ) : (
        <div className="field">
          <span>
            {field.label} {field.note ? <em className="hint">· {field.note}</em> : null}
          </span>
          <div className="stepper">
            <button type="button" className="stepper-btn" aria-label={`Less ${field.label.toLowerCase()}`} disabled={Number(value) <= field.min} onClick={() => onChange(Math.max(field.min, Number(value) - step))}>
              −
            </button>
            <span className="stepper-value" aria-live="polite">
              {value}
            </span>
            <button type="button" className="stepper-btn" aria-label={`More ${field.label.toLowerCase()}`} disabled={Number(value) >= field.max} onClick={() => onChange(Math.min(field.max, Number(value) + step))}>
              +
            </button>
          </div>
        </div>
      );
    }
    default:
      return (
        <TextField
          label={field.label}
          value={String(value ?? '')}
          onChange={onChange}
          placeholder={field.placeholder}
          hint={field.note}
          multiline={field.multiline}
          rows={field.multiline ? 4 : undefined}
        />
      );
  }
}
