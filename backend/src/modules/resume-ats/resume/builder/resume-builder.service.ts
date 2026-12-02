import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../shared/database/prisma.service';
import { CreateResumeDto } from './dto/create-resume.dto';
import { UpdateResumeDto } from './dto/update-resume.dto';

/** Persistence logic for resume data. No ownership checks here - ResumeService does those first. */
@Injectable()
export class ResumeBuilderService {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates the resume and its initial version (v1) atomically. */
  create(userId: string, dto: CreateResumeDto) {
    return this.prisma.$transaction(async (tx) => {
      const resume = await tx.resume.create({ data: { userId, ...dto } });
      await tx.resumeVersion.create({ data: { resumeId: resume.id, versionNumber: 1 } });
      return resume;
    });
  }

  update(id: string, dto: UpdateResumeDto) {
    return this.prisma.resume.update({ where: { id }, data: dto });
  }

  remove(id: string) {
    // Child rows + versions are removed by onDelete: Cascade in the schema.
    return this.prisma.resume.delete({ where: { id } });
  }

  listVersions(resumeId: string) {
    return this.prisma.resumeVersion.findMany({
      where: { resumeId },
      orderBy: { versionNumber: 'asc' },
    });
  }

  /** Next version number = max + 1. The @@unique([resumeId, versionNumber]) constraint guards against races. */
  async createVersion(resumeId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const last = await tx.resumeVersion.aggregate({
          where: { resumeId },
          _max: { versionNumber: true },
        });
        const versionNumber = (last._max.versionNumber ?? 0) + 1;
        return tx.resumeVersion.create({ data: { resumeId, versionNumber } });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Version was created concurrently, please retry');
      }
      throw e;
    }
  }
}
