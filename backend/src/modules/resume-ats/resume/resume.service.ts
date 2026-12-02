import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service';
import { ResumeBuilderService } from './builder/resume-builder.service';
import { CreateResumeDto } from './builder/dto/create-resume.dto';
import { UpdateResumeDto } from './builder/dto/update-resume.dto';
import { TemplateService } from './templates/template.service';
import { ResumeExportService } from './export/resume-export.service';
import { ResumeData, toResumeData } from './resume-data';

const byOrder = { orderBy: { displayOrder: 'asc' as const } };

const withSections = {
  education: byOrder,
  experience: byOrder,
  projects: byOrder,
  skills: byOrder,
  certifications: byOrder,
  versions: { orderBy: { versionNumber: 'asc' as const } },
};

@Injectable()
export class ResumeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly builder: ResumeBuilderService,
    private readonly templates: TemplateService,
    private readonly exporter: ResumeExportService,
  ) {}

  listTemplates() {
    return this.templates.list();
  }

  create(userId: string, dto: CreateResumeDto) {
    if (dto.templateId) this.templates.assertExists(dto.templateId);
    return this.builder.create(userId, { ...dto, templateId: dto.templateId ?? this.templates.defaultId });
  }

  list(userId: string) {
    return this.prisma.resume.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(userId: string, id: string) {
    await this.assertOwner(userId, id);
    return this.prisma.resume.findUnique({ where: { id }, include: withSections });
  }

  async update(userId: string, id: string, dto: UpdateResumeDto) {
    await this.assertOwner(userId, id);
    if (dto.templateId) this.templates.assertExists(dto.templateId);
    return this.builder.update(id, dto);
  }

  async remove(userId: string, id: string) {
    await this.assertOwner(userId, id);
    await this.builder.remove(id);
    return { deleted: true, id };
  }

  async listVersions(userId: string, id: string) {
    await this.assertOwner(userId, id);
    return this.builder.listVersions(id);
  }

  async createVersion(userId: string, id: string) {
    await this.assertOwner(userId, id);
    return this.builder.createVersion(id);
  }

  /** Fetch structured data -> pick template -> render -> PDF bytes. */
  async export(userId: string, id: string, templateIdOverride?: string) {
    const resume = await this.get(userId, id);
    if (!resume) throw new NotFoundException('Resume not found');
    const template = this.templates.get(templateIdOverride ?? resume.templateId);
    const buffer = await this.exporter.renderPdf(toResumeData(resume), template);
    const slug = resume.title.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'resume';
    return { buffer, filename: `${slug}.pdf` };
  }

  /** Structured data for the ATS engine (Flow B). Ownership-checked. */
  async getForAnalysis(
    userId: string,
    id: string,
  ): Promise<{ data: ResumeData; title: string; latestVersion: number | null }> {
    const resume = await this.get(userId, id);
    if (!resume) throw new NotFoundException('Resume not found');
    const latest = resume.versions.length ? resume.versions[resume.versions.length - 1].versionNumber : null;
    return { data: toResumeData(resume), title: resume.title, latestVersion: latest };
  }

  /** 404 if the resume doesn't exist, 403 if it belongs to someone else. Reused by every section endpoint. */
  async assertOwner(userId: string, resumeId: string) {
    const resume = await this.prisma.resume.findUnique({
      where: { id: resumeId },
      select: { id: true, userId: true },
    });
    if (!resume) throw new NotFoundException('Resume not found');
    if (resume.userId !== userId) throw new ForbiddenException('You do not have access to this resume');
    return resume;
  }
}
