import PDFDocument from 'pdfkit';

/** Runs `draw` against a fresh A4 document and resolves with the finished PDF bytes. */
export function renderPdfBuffer(
  draw: (doc: PDFKit.PDFDocument) => void,
  info: { title?: string } = {},
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 45, bottom: 45, left: 50, right: 50 },
      info: { Title: info.title ?? 'Resume', Producer: 'Resume Builder' },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try {
      draw(doc);
      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}
