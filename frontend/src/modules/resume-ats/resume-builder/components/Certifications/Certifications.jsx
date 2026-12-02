import EntryList from '../EntryList.jsx';

export default function Certifications({ entries, onChange }) {
  return <EntryList section="certifications" entries={entries} onChange={onChange} />;
}
