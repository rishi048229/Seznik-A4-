import { Navigate, useParams } from 'react-router';

import { CompareTool, FlattenTool, HeaderFooterTool, MetadataTool, ProtectTool, RepairTool, UnlockTool } from './FixTools';
import { ExtractImagesTool, OcrPdfTool, PdfToDocTool, PdfToPptxTool, PptxToPdfTool } from './FromPdfTools';
import { ImagesToPdf } from './ImagesToPdf';
import { CompressPdf, MergePdfs, OrganizePdf, PageNumbers, PdfToImages, SplitPdf, WatermarkPdf } from './PageTools';
import { BookletTool, CropPdfTool, DeletePagesTool, FitA4Tool, GrayscaleTool, NUpTool, RotatePdfTool } from './PrintTools';
import { DOC_TOOLS, ToPdf } from './ToPdf';

/** /pdf/:tool, one page per converter or page tool (the editor is /pdf/edit). */
export function PdfTool() {
  const { tool = '' } = useParams();
  switch (tool) {
    case 'images':
      return <ImagesToPdf key="images" />;
    case 'scan':
      return <ImagesToPdf key="scan" scan />;
    case 'merge':
      return <MergePdfs />;
    case 'split':
      return <SplitPdf />;
    case 'organize':
      return <OrganizePdf />;
    case 'compress':
      return <CompressPdf />;
    case 'numbers':
      return <PageNumbers />;
    case 'watermark':
      return <WatermarkPdf />;
    case 'pdf-images':
      return <PdfToImages />;
    // Edit & sign: the editor opens in the right mode.
    case 'sign':
      return <Navigate to="/pdf/edit?tool=signature" replace />;
    case 'redact':
      return <Navigate to="/pdf/edit?tool=redact" replace />;
    case 'header-footer':
      return <HeaderFooterTool />;
    case 'metadata':
      return <MetadataTool />;
    // Convert
    case 'pptx':
      return <PptxToPdfTool />;
    case 'pdf-word':
      return <PdfToDocTool key="word" mode="word" />;
    case 'pdf-text':
      return <PdfToDocTool key="text" mode="text" />;
    case 'pdf-pptx':
      return <PdfToPptxTool />;
    case 'extract-images':
      return <ExtractImagesTool />;
    case 'ocr':
      return <OcrPdfTool />;
    // Pages
    case 'rotate':
      return <RotatePdfTool />;
    case 'delete':
      return <DeletePagesTool />;
    case 'crop':
      return <CropPdfTool />;
    // Print-ready A4
    case 'fit-a4':
      return <FitA4Tool />;
    case 'n-up':
      return <NUpTool />;
    case 'booklet':
      return <BookletTool />;
    case 'grayscale':
      return <GrayscaleTool />;
    // Fix & protect
    case 'protect':
      return <ProtectTool />;
    case 'unlock':
      return <UnlockTool />;
    case 'flatten':
      return <FlattenTool />;
    case 'repair':
      return <RepairTool />;
    case 'compare':
      return <CompareTool />;
    default:
      if ((DOC_TOOLS as string[]).includes(tool)) return <ToPdf key={tool} tool={tool as 'word'} />;
      return <Navigate to="/pdf" replace />;
  }
}
