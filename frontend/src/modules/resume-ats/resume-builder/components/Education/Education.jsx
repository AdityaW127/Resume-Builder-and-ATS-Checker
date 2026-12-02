import EntryList from '../EntryList.jsx';

export default function Education({ entries, onChange }) {
  return <EntryList section="education" entries={entries} onChange={onChange} />;
}
