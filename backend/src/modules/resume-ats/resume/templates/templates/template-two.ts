import { ResumeTemplate } from '../template.types';
import { drawResume } from './pdf-layout';

/** Modern: coloured header band, left-barred section headings. */
export const templateTwo: ResumeTemplate = {
  id: 'template-two',
  name: 'Modern',
  description: 'Coloured header band with accent-barred section headings.',
  render(doc, data) {
    drawResume(doc, data, {
      regular: 'Helvetica',
      bold: 'Helvetica-Bold',
      italic: 'Helvetica-Oblique',
      accent: '#0f766e',
      text: '#1a1a1a',
      muted: '#5b6470',
      nameSize: 24,
      headingSize: 11,
      bodySize: 10,
      margin: 50,
      headerStyle: 'band',
      headingStyle: 'bar',
    });
  },
};
