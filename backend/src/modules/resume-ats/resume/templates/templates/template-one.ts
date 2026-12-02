import { ResumeTemplate } from '../template.types';
import { drawResume } from './pdf-layout';

/** Classic: centred header, ruled section headings, serif-free black/navy look. */
export const templateOne: ResumeTemplate = {
  id: 'template-one',
  name: 'Classic',
  description: 'Centred header with ruled section headings. Plain and ATS-friendly.',
  render(doc, data) {
    drawResume(doc, data, {
      regular: 'Helvetica',
      bold: 'Helvetica-Bold',
      italic: 'Helvetica-Oblique',
      accent: '#1f3a5f',
      text: '#111111',
      muted: '#555555',
      nameSize: 22,
      headingSize: 11,
      bodySize: 10,
      margin: 50,
      headerStyle: 'center',
      headingStyle: 'rule',
    });
  },
};
