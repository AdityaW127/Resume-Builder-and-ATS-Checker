import EntryList from '../EntryList.jsx';

export default function Experience({ entries, onChange }) {
  return <EntryList section="experience" entries={entries} onChange={onChange} />;
}
