import { Module } from '@nestjs/common';
import { ResumeController } from './resume.controller';
import { ResumeSectionsController } from './resume-sections.controller';
import { ResumeService } from './resume.service';
import { ResumeBuilderService } from './builder/resume-builder.service';
import { ResumeSectionsService } from './builder/resume-sections.service';
import { TemplateService } from './templates/template.service';
import { ResumeExportService } from './export/resume-export.service';

@Module({
  controllers: [ResumeController, ResumeSectionsController],
  providers: [ResumeService, ResumeBuilderService, ResumeSectionsService, TemplateService, ResumeExportService],
  exports: [ResumeService], // ATS Flow B loads a user's resume through this
})
export class ResumeModule {}
