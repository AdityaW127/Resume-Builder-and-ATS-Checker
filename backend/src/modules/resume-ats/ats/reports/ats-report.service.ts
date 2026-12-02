import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../shared/database/prisma.service';
import { ScoreResult, SuggestionItem } from '../ats.types';
import { CATEGORY_LABELS, CATEGORY_ORDER, CategoryKey } from '../scoring/scoring-rules';

export interface NewReport {
  resumeId: string | null;
  resumeVersion: number | null;
  sourceType: 'UPLOAD' | 'BUILDER';
  sourceName: string;
  jobDescription: string;
  score: ScoreResult;
  details: Record<CategoryKey, Record<string, unknown>>;
  suggestions: SuggestionItem[];
}

const SEVERITY_RANK: Record<string, number> = { CRITICAL: 0, WARNING: 1, INFO: 2 };

@Injectable()
export class AtsReportService {
  constructor(private readonly prisma: PrismaService) {}

  /** Persists the report with its sections and suggestions in one atomic nested write. */
  async create(userId: string, r: NewReport) {
    const row = await this.prisma.atsReport.create({
      data: {
        userId,
        resumeId: r.resumeId,
        resumeVersion: r.resumeVersion,
        sourceType: r.sourceType,
        sourceName: r.sourceName,
        jobDescription: r.jobDescription,
        score: r.score.total,
        sections: {
          create: r.score.categories.map((c) => ({
            category: c.category,
            score: c.score,
            maxScore: c.maxScore,
            status: c.status,
            details: r.details[c.category] as Prisma.InputJsonValue,
          })),
        },
        suggestions: {
          create: r.suggestions.map((s) => ({ category: s.category, message: s.message, severity: s.severity })),
        },
      },
      include: { sections: true, suggestions: true },
    });
    return this.toDto(row);
  }

  async list(userId: string, resumeId?: string) {
    const rows = await this.prisma.atsReport.findMany({
      where: { userId, ...(resumeId ? { resumeId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      score: r.score,
      createdAt: r.createdAt,
      sourceType: r.sourceType,
      sourceName: r.sourceName,
      resumeId: r.resumeId,
      resumeVersion: r.resumeVersion,
      jobDescriptionPreview: r.jobDescription.slice(0, 140),
    }));
  }

  async get(userId: string, id: string) {
    const row = await this.prisma.atsReport.findUnique({ where: { id }, include: { sections: true, suggestions: true } });
    if (!row) throw new NotFoundException('Report not found');
    if (row.userId !== userId) throw new ForbiddenException('You do not have access to this report');
    return this.toDto(row);
  }

  async remove(userId: string, id: string) {
    const row = await this.prisma.atsReport.findUnique({ where: { id }, select: { id: true, userId: true } });
    if (!row) throw new NotFoundException('Report not found');
    if (row.userId !== userId) throw new ForbiddenException('You do not have access to this report');
    await this.prisma.atsReport.delete({ where: { id } }); // sections + suggestions cascade
    return { deleted: true, id };
  }

  private toDto(row: any) {
    const order = (c: string) => CATEGORY_ORDER.indexOf(c as CategoryKey);
    return {
      id: row.id,
      score: row.score,
      createdAt: row.createdAt,
      jobDescription: row.jobDescription,
      sourceType: row.sourceType,
      sourceName: row.sourceName,
      resumeId: row.resumeId,
      resumeVersion: row.resumeVersion,
      categories: [...row.sections]
        .sort((a: any, b: any) => order(a.category) - order(b.category))
        .map((s: any) => ({
          category: s.category,
          label: CATEGORY_LABELS[s.category as CategoryKey] ?? s.category,
          score: s.score,
          maxScore: s.maxScore,
          status: s.status,
          details: s.details ?? {},
        })),
      suggestions: [...row.suggestions]
        .sort(
          (a: any, b: any) =>
            (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9) ||
            order(a.category) - order(b.category) ||
            a.message.localeCompare(b.message),
        )
        .map((s: any) => ({ category: s.category, message: s.message, severity: s.severity })),
    };
  }
}
