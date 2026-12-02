import EntryList from '../EntryList.jsx';

export default function Projects({ entries, onChange }) {
  return <EntryList section="projects" entries={entries} onChange={onChange} />;
}
