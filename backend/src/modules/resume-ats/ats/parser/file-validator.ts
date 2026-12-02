import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export type UploadType = 'pdf' | 'docx';

const ALLOWED_MIME: Record<UploadType, string[]> = {
  pdf: ['application/pdf'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

export interface IncomingFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

/**
 * Validates an uploaded resume: presence, size, extension, declared MIME type, AND real file signature
 * (the first bytes of the file), so a renamed .exe/.zip/.html is rejected.
 * Missing file -> 400. Anything wrong with the file itself -> 422.
 */
export function validateUpload(file?: IncomingFile): { type: UploadType } {
  if (!file || !file.buffer) throw new BadRequestException('No file uploaded. Send the resume as multipart field "file".');
  if (file.size === 0 || file.buffer.length === 0) throw new UnprocessableEntityException('The uploaded file is empty.');
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UnprocessableEntityException(`File is too large. Maximum size is ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`);
  }

  const ext = (file.originalname.split('.').pop() ?? '').toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') {
    throw new UnprocessableEntityException('Unsupported file type. Upload a PDF or DOCX file.');
  }
  const type: UploadType = ext;

  const mimeOk = ALLOWED_MIME[type].includes(file.mimetype) || file.mimetype === 'application/octet-stream';
  if (!mimeOk) throw new UnprocessableEntityException(`File content type "${file.mimetype}" does not match a .${type} file.`);

  const head = file.buffer.subarray(0, 1024).toString('latin1');
  if (type === 'pdf' && !head.includes('%PDF-')) {
    throw new UnprocessableEntityException('This file is not a valid PDF.');
  }
  if (type === 'docx') {
    const isZip = file.buffer[0] === 0x50 && file.buffer[1] === 0x4b && file.buffer[2] === 0x03 && file.buffer[3] === 0x04;
    if (!isZip || !file.buffer.includes(Buffer.from('word/'))) {
      throw new UnprocessableEntityException('This file is not a valid DOCX document.');
    }
  }
  return { type };
}
