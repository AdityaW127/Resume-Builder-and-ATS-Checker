import { ResumeTemplate } from '../template.types';
import { templateOne } from './template-one';
import { templateTwo } from './template-two';

/** Register new templates here. */
export const TEMPLATES: ResumeTemplate[] = [templateOne, templateTwo];
export const DEFAULT_TEMPLATE_ID = templateOne.id;
