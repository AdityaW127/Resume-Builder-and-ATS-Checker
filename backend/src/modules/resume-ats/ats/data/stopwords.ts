/** Words ignored when extracting general (non-dictionary) keywords from a job description. */
const COMMON = `a about above after again against all also am an and any are as at be because been before being below between both but by can
could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its
just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their theirs
them then there these they this those through to too under until up very was we were what when where which while who whom why will with
would you your yours may must shall per via etc`;

const JD_FLUFF = `experience experienced work working works team teams ability able strong strongly knowledge skills skill years year required
requirements requirement preferred responsibilities responsibility role roles job position candidate candidates looking join company
including include includes includes using use used uses understanding good great excellent plus bonus proven demonstrated track record
across within ensure ensuring support supporting develop developing development developer developers build building built create creating
design designing implement implementing maintain maintaining collaborate collaborating collaboration environment environments etc
related relevant new high quality large scale based well like need needs needed want wanted seeking responsible opportunity opportunities
benefits salary apply application please equal employer employment degree bachelor master diploma related field similar minimum least
ideal ideally familiar familiarity hands-on hands take part full time fulltime time day days week weeks month months business
software engineer engineering technical technology technologies solutions solution systems system applications application
product products customer customers client clients stakeholders project projects process processes tasks task daily
lead leading manage managing management drive driving deliver delivering delivery
fresher freshers fresh graduate graduates academic academics personal stack entry junior senior intern interns motivated enthusiastic encouraged
applying ideal modern foundation handson willingness willing learn learning adaptability attention analytical thinking mechanisms mechanism
maintainable reusable scalable clean write writing participate participating activities activity members member field equivalent qualification
qualifications educational education types type location locations job title summary description preferred soft`;

export const STOPWORDS: Set<string> = new Set(`${COMMON} ${JD_FLUFF}`.split(/\s+/).filter(Boolean));
