// Export utilities implemented using html2canvas + jsPDF.
// Note: For large DOM trees or cross-origin images, additional config may be required.
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export async function exportToPNG(element: HTMLElement): Promise<Blob> {
  try {
    const canvas = await html2canvas(element, { useCORS: true });
    return await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b ?? new Blob()), 'image/png')
    );
  } catch (err) {
    console.error('exportToPNG failed', err);
    return new Blob();
  }
}

export async function exportToPDF(element: HTMLElement): Promise<Blob> {
  try {
    const canvas = await html2canvas(element, { useCORS: true });
    const imgData = canvas.toDataURL('image/png');

    // Create a PDF with jsPDF sized to A4 and fit the image while preserving aspect ratio
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgWidthPx = canvas.width;
    const imgHeightPx = canvas.height;

    // convert px to mm (assuming 96 DPI)
    const pxToMm = (px: number) => (px * 25.4) / 96;
    const imgWidth = pxToMm(imgWidthPx);
    const imgHeight = pxToMm(imgHeightPx);

    // fit image to page while preserving aspect
    let renderWidth = imgWidth;
    let renderHeight = imgHeight;
    if (renderWidth > pageWidth) {
      const scale = pageWidth / renderWidth;
      renderWidth = renderWidth * scale;
      renderHeight = renderHeight * scale;
    }
    if (renderHeight > pageHeight) {
      const scale = pageHeight / renderHeight;
      renderWidth = renderWidth * scale;
      renderHeight = renderHeight * scale;
    }

    const x = (pageWidth - renderWidth) / 2;
    const y = 10; // top margin

    pdf.addImage(imgData, 'PNG', x, y, renderWidth, renderHeight);
    const blob = pdf.output('blob');
    return blob;
  } catch (err) {
    console.error('exportToPDF failed', err);
    return new Blob();
  }
}
