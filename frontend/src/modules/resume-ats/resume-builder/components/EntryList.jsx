import { SECTIONS, blankEntry } from '../utils/resumeForm';
import FieldInput from './FieldInput.jsx';

/**
 * Generic "dynamic multiple entries" editor: add, remove and reorder entries of any repeatable section.
 * Each section folder (Education, Experience, …) is a thin wrapper around this component.
 */
export default function EntryList({ section, entries, onChange }) {
  const cfg = SECTIONS[section];

  const setField = (index, name, value) => onChange(entries.map((e, i) => (i === index ? { ...e, [name]: value } : e)));
  const remove = (index) => onChange(entries.filter((_, i) => i !== index));
  const move = (index, delta) => {
    const next = [...entries];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div>
      {entries.length === 0 && <p className="muted">No {cfg.label.toLowerCase()} added yet.</p>}
      {entries.map((entry, index) => (
        <div className="entry" key={entry._key}>
          <div className="entry-head">
            <strong>{cfg.title(entry) || `New ${cfg.item}`}</strong>
            <div className="row">
              <button type="button" className="btn btn-sm" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
              <button type="button" className="btn btn-sm" onClick={() => move(index, 1)} disabled={index === entries.length - 1} aria-label="Move down">↓</button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(index)}>Remove</button>
            </div>
          </div>
          <div className="grid-2">
            {cfg.fields.map((f) => (
              <FieldInput key={f.name} field={f} values={entry} idPrefix={`${section}-${entry._key}`} onChange={(name, value) => setField(index, name, value)} />
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => onChange([...entries, blankEntry(section)])}>+ Add {cfg.item}</button>
    </div>
  );
}
