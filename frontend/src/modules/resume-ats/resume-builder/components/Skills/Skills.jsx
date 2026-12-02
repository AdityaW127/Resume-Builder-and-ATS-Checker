import EntryList from '../EntryList.jsx';

export default function Skills({ entries, onChange }) {
  return <EntryList section="skills" entries={entries} onChange={onChange} />;
}
