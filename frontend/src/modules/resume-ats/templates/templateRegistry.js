import TemplateOne from './TemplateOne/TemplateOne.jsx';
import TemplateTwo from './TemplateTwo/TemplateTwo.jsx';

/**
 * To add a template: create its component folder, add one entry here, and add the matching
 * PDF template (same id) on the backend (resume/templates/templates/index.ts).
 */
export const TEMPLATES = [
  { id: 'template-one', name: 'Classic', description: 'Centred header with ruled section headings.', component: TemplateOne },
  { id: 'template-two', name: 'Modern', description: 'Coloured header band with barred headings.', component: TemplateTwo },
];

export const DEFAULT_TEMPLATE_ID = TEMPLATES[0].id;

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
