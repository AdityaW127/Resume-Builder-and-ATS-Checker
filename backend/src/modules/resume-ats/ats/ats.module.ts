import { Module } from '@nestjs/common';
import { ResumeModule } from '../resume/resume.module';
import { AtsController } from './ats.controller';
import { AtsService } from './ats.service';
import { AtsCheckerService } from './checker/ats-checker.service';
import { FormattingCheckerService } from './checker/formatting-checker.service';
import { KeywordMatcherService } from './checker/keyword-matcher.service';
import { SectionCheckerService } from './checker/section-checker.service';
import { DocxParserService } from './parser/docx-parser.service';
import { PdfParserService } from './parser/pdf-parser.service';
import { ResumeParserService } from './parser/resume-parser.service';
import { AtsReportService } from './reports/ats-report.service';
import { AtsScoreService } from './scoring/ats-score.service';

@Module({
  imports: [ResumeModule],
  controllers: [AtsController],
  providers: [
    AtsService,
    PdfParserService,
    DocxParserService,
    ResumeParserService,
    AtsCheckerService,
    KeywordMatcherService,
    SectionCheckerService,
    FormattingCheckerService,
    AtsScoreService,
    AtsReportService,
  ],
})
export class AtsModule {}
