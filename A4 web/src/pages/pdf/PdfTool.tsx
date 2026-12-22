import { Navigate, useParams } from 'react-router';

import { ImagesToPdf } from './ImagesToPdf';
import { CompressPdf, MergePdfs, OrganizePdf, PageNumbers, PdfToImages, SplitPdf, WatermarkPdf } from './PageTools';
import { DOC_TOOLS, ToPdf } from './ToPdf';

/** /pdf/:tool, one page per converter or page tool (the editor is /pdf/edit). */
export function PdfTool() {
  const { tool = '' } = useParams();
  switch (tool) {
    case 'images':
      return <ImagesToPdf />;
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
    default:
      if ((DOC_TOOLS as string[]).includes(tool)) return <ToPdf key={tool} tool={tool as 'word'} />;
      return <Navigate to="/pdf" replace />;
  }
}
