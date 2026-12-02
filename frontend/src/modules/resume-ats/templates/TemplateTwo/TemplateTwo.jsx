import { contactLine, ResumeBody } from '../shared.jsx';

const Heading = ({ children }) => <div className="p-heading">{children}</div>;

/** Modern: coloured header band, barred headings. Mirrors backend template "template-two". */
export default function TemplateTwo({ resume }) {
  return (
    <div className="paper paper-two">
      <div className="p-head">
        <div className="p-name">{resume.fullName || 'Your Name'}</div>
        <div className="p-contact">{contactLine(resume)}</div>
      </div>
      <ResumeBody resume={resume} Heading={Heading} />
    </div>
  );
}
