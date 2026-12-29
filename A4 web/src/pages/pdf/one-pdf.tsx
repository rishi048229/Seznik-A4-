import { useState, type ReactNode } from 'react';

import { useToolUsage } from '~/lib/tools-usage';

import { message, OnePdf, useResult, type LoadedPdf } from './PageTools';
import { Honest, PdfResult, Progress, ToolFrame, useCharge, useToastLine, type ResultFile } from './parts';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/**
 * The common shape of a "one PDF in, one PDF out" tool page (rotate, crop, resize, protect…): the file on the
 * left with the options, the result (or a hint) on the right. Each new result is charged once, on its first
 * download, print or send, like every other PDF & Convert tool.
 */
export function useOnePdfTool() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [pdf, setPdfState] = useState<LoadedPdf | null>(null);
  const [result, setResult] = useResult<ResultFile & { note?: ReactNode; title?: string }>();
  const [working, setWorking] = useState<{ label: string; done?: number; total?: number } | null>(null);
  const charge = useCharge(tool, 'convert', result?.id ?? '', say);

  function setPdf(p: LoadedPdf | null) {
    setPdfState(p);
    setResult(null);
  }

  /** Runs `fn` with a progress line; a thrown error becomes a message that stays on screen. */
  async function run(label: string, fn: (progress: (done: number, total: number, label?: string) => void) => Promise<(ResultFile & { note?: ReactNode; title?: string }) | null>) {
    if (working) return;
    setWorking({ label });
    const out = await fn((done, total, l) => setWorking({ label: l ?? label, done, total })).catch((e: unknown) => {
      say(message(e, 'Something went wrong with this PDF'), 'error');
      return null;
    });
    setWorking(null);
    if (out) setResult(out);
  }

  return { tool, toast, say, pdf, setPdf, result, setResult, working, charge, run };
}

export type OnePdfState = ReturnType<typeof useOnePdfTool>;

export function OnePdfPage({
  state,
  title,
  caption,
  icon,
  emptyTitle,
  emptyText,
  options,
  action,
  honest,
  resultTitle,
  preview,
  wide,
  onLoaded,
  result: customResult,
}: {
  state: OnePdfState;
  title: string;
  caption: string;
  icon: ReactNode;
  emptyTitle: string;
  emptyText: string;
  /** Option fields, shown once a PDF is open. */
  options?: ReactNode;
  action: { label: string; busyLabel?: string; disabled?: boolean; onClick: () => void };
  honest?: ReactNode;
  resultTitle: string;
  /** Shown on the right before the result exists (page thumbnails, previews). */
  preview?: ReactNode;
  wide?: boolean;
  /** Called after a PDF is opened (read its details, etc.). */
  onLoaded?: (pdf: LoadedPdf) => void;
  /** Replaces the standard result card (files that cannot be previewed, like password-protected ones). */
  result?: ReactNode;
}) {
  const { pdf, setPdf, result, setResult, working, charge, tool, toast } = state;
  return (
    <ToolFrame title={title} caption={caption} kind="convert" tool={tool} wide={wide}>
      <div className="pdf-work">
        <div className="pdf-side">
          <OnePdf
            loaded={pdf}
            onLoad={(p) => {
              setPdf(p);
              onLoaded?.(p);
            }}
            onClear={() => setPdf(null)}
          />
          {pdf ? (
            <div className="card pdf-card">
              <h3>
                {icon} {title}
              </h3>
              {options}
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!working || action.disabled} onClick={action.onClick}>
                {icon} {working ? (action.busyLabel ?? 'Working…') : action.label}
              </button>
            </div>
          ) : null}
          {working ? <Progress label={working.label} done={working.done} total={working.total} /> : null}
          {honest ? <Honest>{honest}</Honest> : null}
        </div>
        <div className="pdf-main">
          {result && customResult ? (
            customResult
          ) : result ? (
            <PdfResult file={result.value} charge={charge} onReset={() => setResult(null)} title={result.value.title ?? resultTitle} note={result.value.note} />
          ) : pdf && preview ? (
            preview
          ) : (
            <div className="card pdf-panel">
              <StoryBox className="big-ico">{icon}</StoryBox>
              <h2>{emptyTitle}</h2>
              <p>{emptyText}</p>
            </div>
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}
