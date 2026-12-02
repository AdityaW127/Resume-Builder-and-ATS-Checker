import { contactLine, ResumeBody } from '../shared.jsx';

const Heading = ({ children }) => <div className="p-heading">{children}</div>;

/** Classic: centred header, ruled headings. Mirrors backend template "template-one". */
export default function TemplateOne({ resume }) {
  return (
    <div className="paper paper-one">
      <div className="p-head">
        <div className="p-name">{resume.fullName || 'Your Name'}</div>
        <div className="p-contact">{contactLine(resume)}</div>
      </div>
      <ResumeBody resume={resume} Heading={Heading} />
    </div>
  );
}
