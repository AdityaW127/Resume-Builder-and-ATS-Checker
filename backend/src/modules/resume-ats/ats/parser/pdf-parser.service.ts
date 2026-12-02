import { Injectable, UnprocessableEntityException } from '@nestjs/common';

const MAX_PAGES = 10;

interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

/**
 * Extracts plain text from PDFs using Mozilla's pdfjs-dist (legacy build, no canvas needed).
 * Text items are regrouped into lines by their vertical position; large horizontal gaps are kept as
 * runs of spaces so right-aligned dates and column layouts stay visible to the parser.
 */
@Injectable()
export class PdfParserService {
  private pdfjs: any;

  private async lib() {
    // pdfjs-dist ships ES modules only; a dynamic import() works from this CommonJS app.
    // @ts-ignore - legacy build has no stable type entry point under nodenext
    this.pdfjs ??= await import('pdfjs-dist/legacy/build/pdf.mjs');
    return this.pdfjs;
  }

  /** Any failure becomes a controlled 422, never a crash. */
  async extract(buffer: Buffer): Promise<{ text: string; pageCount: number; links: string[] }> {
    let doc: any;
    try {
      const pdfjs = await this.lib();
      const task = pdfjs.getDocument({
        data: new Uint8Array(buffer), // private copy: pdf.js may take ownership of the underlying memory
        useSystemFonts: false,
        disableFontFace: true,
        isEvalSupported: false,
        verbosity: 0,
      });
      doc = await task.promise;

      const pageCount: number = doc.numPages;
      const pages: string[] = [];
      const links: string[] = [];
      for (let n = 1; n <= Math.min(pageCount, MAX_PAGES); n++) {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        pages.push(this.pageToText(content.items as TextItem[]));
        // Clickable words like "LinkedIn" or "GitHub" keep their address in a link annotation, not in the text.
        try {
          for (const a of await page.getAnnotations()) if (typeof a.url === 'string' && a.url) links.push(a.url);
        } catch {
          /* annotations are optional */
        }
        page.cleanup();
      }
      return { text: pages.join('\n\n'), pageCount, links };
    } catch {
      throw new UnprocessableEntityException('The PDF could not be read. It may be corrupted or password-protected.');
    } finally {
      try {
        await doc?.destroy();
      } catch {
        /* ignore */
      }
    }
  }

  private pageToText(items: TextItem[]): string {
    const lines: string[] = [];
    let line = '';
    let lastY: number | null = null;
    let lastHeight = 10;
    let prevEnd = 0;

    const flush = () => {
      if (line.trim()) lines.push(line.trimEnd());
      line = '';
    };

    for (const it of items) {
      if (typeof it.str !== 'string') continue;
      const x = it.transform[4];
      const y = it.transform[5];

      // pdf.js emits whitespace-only items whose width is the horizontal gap: keep wide gaps (columns, right-aligned dates).
      if (!it.str.trim()) {
        if (line && !it.hasEOL && it.width > 0) line += it.width > lastHeight * 2.5 ? '   ' : ' ';
        prevEnd = x + (it.width || 0);
        if (it.hasEOL) {
          flush();
          lastY = null;
        }
        continue;
      }
      const height = it.height || lastHeight;

      if (lastY !== null && Math.abs(y - lastY) > Math.max(2, height * 0.4)) {
        flush();
        // a vertical gap much larger than the line height marks a paragraph / entry break
        if (Math.abs(lastY - y) > Math.max(lastHeight, height) * 2.2) lines.push('');
      } else if (line && it.str) {
        const gap = x - prevEnd;
        if (gap > height * 2.5) line += '   ';
        else if (gap > height * 0.15 && !line.endsWith(' ') && !it.str.startsWith(' ')) line += ' ';
      }

      line += it.str;
      prevEnd = x + (it.width || 0);
      lastY = y;
      lastHeight = height;
      if (it.hasEOL) {
        flush();
        lastY = null;
      }
    }
    flush();
    return lines.join('\n');
  }
}
