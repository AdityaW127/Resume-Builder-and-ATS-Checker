import { ResumeData } from '../resume-data';

/**
 * A backend (PDF) resume template. To add a new template:
 *  1. create templates/template-xyz.ts exporting a ResumeTemplate
 *  2. add it to templates/index.ts
 * Nothing in the builder, controller, or export service changes.
 */
export interface ResumeTemplate {
  id: string;
  name: string;
  description: string;
  render(doc: PDFKit.PDFDocument, data: ResumeData): void;
}
