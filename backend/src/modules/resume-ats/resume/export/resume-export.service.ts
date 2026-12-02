import { Injectable } from '@nestjs/common';
import { ResumeData } from '../resume-data';
import { ResumeTemplate } from '../templates/template.types';
import { renderPdfBuffer } from './pdf/pdf-renderer';

/** Turns (structured data + template) into PDF bytes. Knows nothing about the database. */
@Injectable()
export class ResumeExportService {
  renderPdf(data: ResumeData, template: ResumeTemplate): Promise<Buffer> {
    return renderPdfBuffer((doc) => template.render(doc, data), {
      title: data.personal.fullName ? `${data.personal.fullName} - Resume` : 'Resume',
    });
  }
}
