import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { StorageService } from '../../../shared/storage/storage.service';
import { ResumeService } from '../resume/resume.service';
import { AnalysisInput } from './ats.types';
import { AtsCheckerService } from './checker/ats-checker.service';
import { IncomingFile, validateUpload } from './parser/file-validator';
import { ResumeParserService } from './parser/resume-parser.service';
import { CheckResumeDto } from './reports/dto/check-resume.dto';
import { CheckUploadDto } from './reports/dto/check-upload.dto';
import { AtsReportService } from './reports/ats-report.service';
import { buildDetails } from './reports/report-details';
import { AtsScoreService } from './scoring/ats-score.service';
import { builderHeadings, buildResumeText } from './utils/resume-text';
import { wordCount } from './utils/text';

const BUCKET = 'ats-uploads';

/** Orchestrates the ATS flows. Contains no analysis or scoring logic of its own. */
@Injectable()
export class AtsService {
  constructor(
    private readonly storage: StorageService,
    private readonly parser: ResumeParserService,
    private readonly checker: AtsCheckerService,
    private readonly scorer: AtsScoreService,
    private readonly reports: AtsReportService,
    private readonly resumes: ResumeService,
  ) {}

  /** Flow A step 1: validate -> extract text -> parse -> store. Returns what the parser understood. */
  async upload(userId: string, file?: IncomingFile) {
    const { type } = validateUpload(file);
    const f = file as IncomingFile;
    const parsed = await this.parser.parseFile(f.buffer, type); // throws 422 on unreadable files

    const fileId = await this.storage.save(userId, BUCKET, f.buffer, {
      originalName: f.originalname.slice(0, 200),
      type,
      mimeType: f.mimetype,
      sizeBytes: f.size,
    });

    return {
      fileId,
      fileName: f.originalname,
      fileType: type,
      sizeBytes: f.size,
      pageCount: parsed.pageCount,
      wordCount: wordCount(parsed.text),
      headings: parsed.headings,
      warnings: parsed.warnings,
      parsed: parsed.data,
    };
  }

  /** Flow A step 2: previously uploaded file + job description -> report. */
  async checkUpload(userId: string, dto: CheckUploadDto) {
    const { buffer, meta } = await this.storage.read(userId, BUCKET, dto.fileId);
    const parsed = await this.parser.parseFile(buffer, meta.type as 'pdf' | 'docx');
    const input: AnalysisInput = {
      source: 'upload',
      sourceName: meta.originalName,
      data: parsed.data,
      text: parsed.text,
      pageCount: parsed.pageCount,
      headings: parsed.headings,
      educationText: parsed.educationText,
    };
    return this.run(userId, input, dto.jobDescription, { resumeId: null, resumeVersion: null });
  }

  /** Flow B: a Resume Builder resume + job description -> report. Ownership is checked by ResumeService. */
  async checkResume(userId: string, resumeId: string, dto: CheckResumeDto) {
    const { data, title, latestVersion } = await this.resumes.getForAnalysis(userId, resumeId);
    const text = buildResumeText(data);
    if (wordCount(text) < 20) {
      throw new UnprocessableEntityException('This resume has almost no content yet. Fill in its sections before running an ATS check.');
    }
    const input: AnalysisInput = {
      source: 'builder',
      sourceName: title,
      data,
      text,
      pageCount: null,
      headings: builderHeadings(data),
    };
    return this.run(userId, input, dto.jobDescription, { resumeId, resumeVersion: latestVersion });
  }

  private async run(
    userId: string,
    input: AnalysisInput,
    jobDescription: string,
    link: { resumeId: string | null; resumeVersion: number | null },
  ) {
    const analysis = this.checker.analyze(input, jobDescription, new Date());
    const score = this.scorer.score(analysis);
    const suggestions = this.checker.buildSuggestions(analysis);

    return this.reports.create(userId, {
      ...link,
      sourceType: input.source === 'upload' ? 'UPLOAD' : 'BUILDER',
      sourceName: input.sourceName,
      jobDescription,
      score,
      details: buildDetails(analysis, score),
      suggestions,
    });
  }
}
