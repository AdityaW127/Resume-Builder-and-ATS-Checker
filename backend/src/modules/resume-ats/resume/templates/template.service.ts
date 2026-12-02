import { BadRequestException, Injectable } from '@nestjs/common';
import { ResumeTemplate } from './template.types';
import { DEFAULT_TEMPLATE_ID, TEMPLATES } from './templates';

@Injectable()
export class TemplateService {
  readonly defaultId = DEFAULT_TEMPLATE_ID;

  list() {
    return TEMPLATES.map(({ id, name, description }) => ({ id, name, description }));
  }

  has(id: string) {
    return TEMPLATES.some((t) => t.id === id);
  }

  /** Throws 400 for an unknown template id. */
  assertExists(id: string) {
    if (!this.has(id)) throw new BadRequestException(`Unknown template "${id}"`);
  }

  get(id?: string | null): ResumeTemplate {
    const found = TEMPLATES.find((t) => t.id === (id ?? this.defaultId));
    if (!found) throw new BadRequestException(`Unknown template "${id}"`);
    return found;
  }
}
