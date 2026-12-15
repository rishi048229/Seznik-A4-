export type PrintKind =
  | 'document'
  | 'image'
  | 'web'
  | 'tattoo'
  | 'invoice'
  | 'label'
  | 'template'
  | 'canvas';

export type PrintJob = {
  id: string;
  title: string;
  kind: PrintKind;
  uriOrHtml: string;
  copies: number;
  /** Kept for old saved jobs; the printer prints black only. */
  color?: boolean;
  orientation: 'portrait' | 'landscape';
  pageRange?: string;
  mirrored?: boolean;
  createdAt: number;
  status: 'queued' | 'needs_printer' | 'sent';
};

export interface PrinterDriver {
  isConnected(): boolean;
  connect(): Promise<void>;
  print(job: PrintJob, settings: import('@/lib/printer/settings').PrintSettings): Promise<void>;
}
