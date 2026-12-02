import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../shared/database/prisma.service';
import { ResumeService } from '../resume.service';

export type SectionName = 'education' | 'experience' | 'projects' | 'skills' | 'certifications';

/** Section name -> Prisma delegate name. All five sections share identical add/update/remove/reorder logic. */
const DELEGATES: Record<SectionName, string> = {
  education: 'resumeEducation',
  experience: 'resumeExperience',
  projects: 'resumeProject',
  skills: 'resumeSkill',
  certifications: 'resumeCertification',
};

@Injectable()
export class ResumeSectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly resumes: ResumeService,
  ) {}

  private model(section: SectionName): any {
    return (this.prisma as any)[DELEGATES[section]];
  }

  async add(userId: string, resumeId: string, section: SectionName, dto: object) {
    await this.resumes.assertOwner(userId, resumeId);
    const data = this.normalise(section, dto);
    this.validateDates(data);

    const last = await this.model(section).aggregate({
      where: { resumeId },
      _max: { displayOrder: true },
    });
    const displayOrder = (last._max.displayOrder ?? -1) + 1;

    const entry = await this.model(section).create({ data: { ...data, resumeId, displayOrder } });
    await this.touch(resumeId);
    return entry;
  }

  async update(userId: string, resumeId: string, section: SectionName, entryId: string, dto: object) {
    await this.resumes.assertOwner(userId, resumeId);
    const existing = await this.findEntry(section, resumeId, entryId);
    const data = this.normalise(section, dto, existing);
    this.validateDates(data, existing);

    const entry = await this.model(section).update({ where: { id: entryId }, data });
    await this.touch(resumeId);
    return entry;
  }

  async remove(userId: string, resumeId: string, section: SectionName, entryId: string) {
    await this.resumes.assertOwner(userId, resumeId);
    await this.findEntry(section, resumeId, entryId);
    await this.model(section).delete({ where: { id: entryId } });
    await this.touch(resumeId);
    return { deleted: true, id: entryId };
  }

  async reorder(userId: string, resumeId: string, section: SectionName, ids: string[]) {
    await this.resumes.assertOwner(userId, resumeId);
    const model = this.model(section);

    const existing = await model.findMany({ where: { resumeId }, select: { id: true } });
    const existingIds = new Set<string>(existing.map((e: { id: string }) => e.id));
    if (ids.length !== existingIds.size || !ids.every((id) => existingIds.has(id))) {
      throw new BadRequestException('ids must contain every entry of this section exactly once');
    }

    await this.prisma.$transaction(
      ids.map((id, index) => model.update({ where: { id }, data: { displayOrder: index } })),
    );
    await this.touch(resumeId);
    return model.findMany({ where: { resumeId }, orderBy: { displayOrder: 'asc' } });
  }

  // -- helpers --

  /** Entry must exist AND belong to this resume - prevents editing another resume's entry by swapping ids. */
  private async findEntry(section: SectionName, resumeId: string, entryId: string) {
    const entry = await this.model(section).findFirst({ where: { id: entryId, resumeId } });
    if (!entry) throw new NotFoundException('Entry not found');
    return entry;
  }

  private normalise(section: SectionName, dto: object, existing?: any): Record<string, any> {
    const data: Record<string, any> = { ...dto };
    if (section === 'experience') {
      const isCurrent = data.isCurrent !== undefined ? data.isCurrent : existing?.isCurrent;
      if (isCurrent) data.endDate = null; // a current job has no end date
    }
    return data;
  }

  private validateDates(data: Record<string, any>, existing?: any) {
    const start = data.startDate !== undefined ? data.startDate : existing?.startDate;
    const end = data.endDate !== undefined ? data.endDate : existing?.endDate;
    if (start && end && end < start) {
      throw new BadRequestException('endDate cannot be before startDate');
    }
  }

  private touch(resumeId: string) {
    return this.prisma.resume.update({ where: { id: resumeId }, data: { updatedAt: new Date() } });
  }
}
