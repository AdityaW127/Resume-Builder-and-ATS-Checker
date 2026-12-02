import { ResumeData } from '../../resume-data';

export interface Theme {
  regular: string;
  bold: string;
  italic: string;
  accent: string;
  text: string;
  muted: string;
  nameSize: number;
  headingSize: number;
  bodySize: number;
  margin: number;
  headerStyle: 'center' | 'band';
  headingStyle: 'rule' | 'bar';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDate(iso?: string | null): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1] ?? ''} ${m[1]}`.trim();
}

export function fmtRange(start?: string | null, end?: string | null, current = false): string {
  const s = fmtDate(start);
  const e = current ? 'Present' : fmtDate(end);
  if (s && e) return `${s} - ${e}`;
  return s || e;
}

const BULLET_RE = /^[\u2022\u25CF\u25AA*\-\u2013]\s+/;

function bulletLines(text?: string | null): { bullets: boolean; lines: string[] } {
  const lines = (text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bullets = lines.length > 1 || lines.some((l) => BULLET_RE.test(l));
  return { bullets, lines: lines.map((l) => l.replace(BULLET_RE, '')) };
}

function ensureSpace(doc: PDFKit.PDFDocument, needed: number) {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) doc.addPage();
}

function contentWidth(doc: PDFKit.PDFDocument) {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function drawHeader(doc: PDFKit.PDFDocument, data: ResumeData, t: Theme) {
  const p = data.personal;
  const name = p.fullName?.trim() || 'Your Name';
  const contact = [p.email, p.phone, p.location, p.linkedinUrl, p.githubUrl].filter(Boolean).join('  |  ');
  const left = doc.page.margins.left;
  const w = contentWidth(doc);

  if (t.headerStyle === 'band') {
    const bandH = contact ? 78 : 60;
    doc.save().rect(0, 0, doc.page.width, bandH).fill(t.accent).restore();
    doc.fillColor('#ffffff').font(t.bold).fontSize(t.nameSize).text(name, left, 20, { width: w, align: 'left' });
    if (contact) doc.font(t.regular).fontSize(t.bodySize - 1).text(contact, left, doc.y + 2, { width: w });
    doc.y = bandH + 14;
  } else {
    doc.fillColor(t.text).font(t.bold).fontSize(t.nameSize).text(name, left, doc.y, { width: w, align: 'center' });
    if (contact) {
      doc.fillColor(t.muted).font(t.regular).fontSize(t.bodySize - 1).text(contact, left, doc.y + 2, { width: w, align: 'center' });
    }
    doc.moveDown(0.6);
  }
  doc.fillColor(t.text);
}

function drawHeading(doc: PDFKit.PDFDocument, title: string, t: Theme) {
  ensureSpace(doc, 60);
  doc.moveDown(0.5);
  const left = doc.page.margins.left;
  const w = contentWidth(doc);
  const y = doc.y;
  if (t.headingStyle === 'bar') {
    doc.save().rect(left, y, 4, t.headingSize + 2).fill(t.accent).restore();
    doc.fillColor(t.accent).font(t.bold).fontSize(t.headingSize).text(title.toUpperCase(), left + 10, y, { width: w - 10 });
    doc.moveDown(0.3);
  } else {
    doc.fillColor(t.accent).font(t.bold).fontSize(t.headingSize).text(title.toUpperCase(), left, y, { width: w });
    const ry = doc.y + 1;
    doc.save().moveTo(left, ry).lineTo(left + w, ry).lineWidth(0.8).strokeColor(t.accent).stroke().restore();
    doc.y = ry + 5;
  }
  doc.fillColor(t.text).font(t.regular).fontSize(t.bodySize);
}

/** Left text + right-aligned text on the same baseline. */
function drawTitleLine(doc: PDFKit.PDFDocument, left: string, right: string, t: Theme) {
  ensureSpace(doc, 45);
  const x = doc.page.margins.left;
  const w = contentWidth(doc);
  const y = doc.y;
  const rightW = right ? Math.min(150, doc.font(t.regular).fontSize(t.bodySize).widthOfString(right) + 4) : 0;
  doc.font(t.bold).fontSize(t.bodySize + 0.5).fillColor(t.text).text(left, x, y, { width: w - rightW - 8 });
  const afterLeft = doc.y;
  if (right) {
    doc.font(t.regular).fontSize(t.bodySize - 0.5).fillColor(t.muted).text(right, x, y, { width: w, align: 'right' });
  }
  doc.y = Math.max(afterLeft, doc.y);
  doc.fillColor(t.text).font(t.regular).fontSize(t.bodySize);
}

function drawSubLine(doc: PDFKit.PDFDocument, text: string, t: Theme) {
  if (!text) return;
  doc.font(t.italic).fontSize(t.bodySize - 0.5).fillColor(t.muted).text(text, doc.page.margins.left, doc.y, { width: contentWidth(doc) });
  doc.fillColor(t.text).font(t.regular).fontSize(t.bodySize);
}

function drawBody(doc: PDFKit.PDFDocument, text: string | null | undefined, t: Theme) {
  const { bullets, lines } = bulletLines(text);
  if (!lines.length) return;
  const x = doc.page.margins.left;
  const w = contentWidth(doc);
  doc.font(t.regular).fontSize(t.bodySize).fillColor(t.text);
  if (!bullets) {
    doc.text(lines.join(' '), x, doc.y + 1, { width: w });
    return;
  }
  for (const line of lines) {
    ensureSpace(doc, 24);
    const y = doc.y + 1;
    doc.text('\u2022', x + 4, y, { width: 10 });
    doc.text(line, x + 16, y, { width: w - 16 });
  }
}

export function drawResume(doc: PDFKit.PDFDocument, data: ResumeData, t: Theme) {
  const left = doc.page.margins.left;
  doc.x = left;
  drawHeader(doc, data, t);

  if (data.personal.summary?.trim()) {
    drawHeading(doc, 'Summary', t);
    doc.text(data.personal.summary.trim(), left, doc.y, { width: contentWidth(doc) });
  }

  if (data.experience.length) {
    drawHeading(doc, 'Experience', t);
    for (const e of data.experience) {
      drawTitleLine(doc, e.position || e.company, fmtRange(e.startDate, e.endDate, e.isCurrent), t);
      drawSubLine(doc, [e.position ? e.company : '', e.location].filter(Boolean).join(', '), t);
      drawBody(doc, e.description, t);
      doc.moveDown(0.5);
    }
  }

  if (data.projects.length) {
    drawHeading(doc, 'Projects', t);
    for (const p of data.projects) {
      drawTitleLine(doc, p.name, p.projectUrl ?? '', t);
      drawSubLine(doc, p.technologies ? `Technologies: ${p.technologies}` : '', t);
      drawBody(doc, p.description, t);
      doc.moveDown(0.5);
    }
  }

  if (data.education.length) {
    drawHeading(doc, 'Education', t);
    for (const e of data.education) {
      drawTitleLine(doc, [e.degree, e.field].filter(Boolean).join(' in '), fmtRange(e.startDate, e.endDate), t);
      drawSubLine(doc, e.institution, t);
      drawBody(doc, e.description, t);
      doc.moveDown(0.5);
    }
  }

  if (data.skills.length) {
    drawHeading(doc, 'Skills', t);
    const groups = new Map<string, string[]>();
    for (const s of data.skills) {
      const key = (s.skillType ?? 'TECHNICAL').toUpperCase();
      groups.set(key, [...(groups.get(key) ?? []), s.skillName]);
    }
    const label: Record<string, string> = { TECHNICAL: 'Technical', SOFT: 'Soft Skills', LANGUAGE: 'Languages', TOOL: 'Tools', OTHER: 'Other' };
    const useLabels = groups.size > 1;
    for (const [key, names] of groups) {
      ensureSpace(doc, 20);
      const text = names.join(', ');
      if (useLabels) {
        doc.font(t.bold).text(`${label[key] ?? key}: `, left, doc.y, { continued: true, width: contentWidth(doc) });
        doc.font(t.regular).text(text);
      } else {
        doc.font(t.regular).text(text, left, doc.y, { width: contentWidth(doc) });
      }
    }
  }

  if (data.certifications.length) {
    drawHeading(doc, 'Certifications', t);
    for (const c of data.certifications) {
      drawTitleLine(doc, c.name, fmtDate(c.issueDate), t);
      drawSubLine(doc, c.issuer ?? '', t);
      doc.moveDown(0.3);
    }
  }
}
