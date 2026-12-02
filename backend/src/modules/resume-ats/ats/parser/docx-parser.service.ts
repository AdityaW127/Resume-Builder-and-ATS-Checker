import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import * as mammoth from 'mammoth';

/** mammoth's raw-text mode drops bullet markers; converting via HTML keeps list items and table rows. */
function htmlToText(html: string): string {
  return html
    .replace(/<li[^>]*>/gi, '\n\u2022 ')
    .replace(/<\/(?:p|h[1-6]|li|tr|div|ul|ol)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/t[dh]>/gi, '   ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n\s*\n(?=\u2022)/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

@Injectable()
export class DocxParserService {
  async extract(buffer: Buffer): Promise<{ text: string }> {
    try {
      const result = await mammoth.convertToHtml({ buffer });
      return { text: htmlToText(String(result.value ?? '')) };
    } catch {
      throw new UnprocessableEntityException('The DOCX file could not be read. It may be corrupted.');
    }
  }
}
