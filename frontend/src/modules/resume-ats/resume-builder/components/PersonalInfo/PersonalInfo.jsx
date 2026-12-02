import { PERSONAL_FIELDS } from '../../utils/resumeForm';
import FieldInput from '../FieldInput.jsx';

export default function PersonalInfo({ values, onChange }) {
  return (
    <div className="grid-2">
      {PERSONAL_FIELDS.map((f) => (
        <FieldInput key={f.name} field={f} values={values} idPrefix="personal" onChange={onChange} />
      ))}
    </div>
  );
}
