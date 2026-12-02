/** Renders one field from a field definition (see utils/resumeForm.js). */
export default function FieldInput({ field, values, onChange, idPrefix }) {
  const id = `${idPrefix}-${field.name}`;
  const value = values[field.name];

  if (field.type === 'checkbox') {
    return (
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(field.name, e.target.checked)} />
        <span>{field.label}</span>
      </label>
    );
  }

  const common = { id, className: 'input', value: value ?? '', placeholder: field.placeholder, onChange: (e) => onChange(field.name, e.target.value) };
  let control;
  if (field.type === 'textarea') control = <textarea {...common} />;
  else if (field.type === 'select') control = <select {...common}>{field.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  else control = <input {...common} type={field.type} disabled={field.disabledWhen?.(values)} />;

  return (
    <label className="field" htmlFor={id} style={field.wide ? { gridColumn: '1 / -1' } : undefined}>
      <span>{field.label}{field.required ? ' *' : ''}</span>
      {control}
    </label>
  );
}
