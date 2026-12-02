/** Strong resume action verbs (base form). isActionVerb() also accepts -ed / -ing / -s forms and most past-tense words. */
export const ACTION_VERBS: Set<string> = new Set(`
achieve accelerate act adapt address administer advise analyze analyse annotate answer apply architect arrange assemble assess assign assist attend audit author automate
begin boost brief build calculate capture centralize chair clean coach code collaborate collect communicate compile complete compose conduct configure connect consolidate construct consult contribute control convert coordinate
create cut customize debug decrease define deliver demonstrate deploy derive describe design detect determine develop devise diagnose direct discover document draft drive earn edit educate eliminate enable encourage enforce engage engineer enhance ensure establish estimate evaluate examine execute expand experiment explain explore export extend extract
facilitate familiarize fetch fix focus follow forecast formulate foster found gain gather generate give grow guide handle help identify illustrate implement import improve incorporate increase indicate influence inform ingest initiate innovate inspect install instruct integrate interface interpret interview introduce invent investigate join keep label launch lead learn leverage lift link maintain manage map market measure mentor merge migrate model modernize modify monitor motivate navigate negotiate normalize observe obtain onboard operate optimize orchestrate organize originate outline oversee own parse participate partner perform pilot pioneer plan practice prepare present prioritize process procure produce program promote propose prototype provide publish query raise rank rate read rebuild recommend reconcile record recruit redesign reduce refactor refine regulate reinforce release remodel render replace report represent research resolve respond restore restructure retrieve review revise revamp route run sanitize save scale schedule scrape screen script secure select separate serve set setup share shape ship simplify simulate solve source speak spearhead standardize start streamline strengthen structure study submit summarize supervise supply support surface sustain synchronize synthesize tabulate target teach test tested track train transcribe transform translate troubleshoot tune tutor uncover unify update upgrade upload use utilize validate verify visualize visualise volunteer win write
built led ran wrote drove won saw made took taught began kept held sold spent gave found got grew brought thought chose forged spun
`.split(/\s+/).filter(Boolean));

/** -ed words that are adjectives, not verbs, so the past-tense fallback must not accept them. */
const NON_VERB_ED = new Set(['related', 'based', 'limited', 'skilled', 'experienced', 'certified', 'advanced', 'detailed', 'motivated', 'dedicated', 'qualified', 'talented', 'unlimited', 'interested', 'organized', 'excited', 'seasoned', 'proven', 'required', 'preferred', 'needed']);

export function isActionVerb(word: string): boolean {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length < 3) return false;
  const candidates = [w, w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ied$/, 'y'), w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')];
  if (candidates.some((c) => ACTION_VERBS.has(c))) return true;
  // Past tense fallback ("Spearheaded", "Orchestrated"...), minus common adjectives.
  return /^[a-z]{4,}ed$/.test(w) && !NON_VERB_ED.has(w);
}
