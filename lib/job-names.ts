// The names companies write today, and the simple roles behind each one (UX-74). A name adds no role to the map: it points at one or two we have.
// Plain data, checked by tests/job-names.test.ts. Order matters: the first name that matches a title wins, so the precise ones come first.
export type JobName = { id: string; name: string; aka: readonly string[]; mix: readonly [string] | readonly [string, string]; says: string; match: RegExp };

const ai = String.raw`(?:gen ?)?(?:ai|ia)`;
export const jobNames: readonly JobName[] = [
  { id: "forward-deployed", name: "Forward deployed engineer", aka: ["FDE"], mix: ["fullstack", "ai-engineer"], match: /forward[- ]deployed|\bfde\b/i,
    says: "You build at the customer's side: understand their problem, connect their data and ship something that works for them. You talk to people as much as you code." },
  { id: "mlops", name: "MLOps engineer", aka: ["ML platform engineer"], mix: ["ml-engineer", "devops"], match: /\bml ?ops\b|machine learning (operations|platform)|\bml platform/i,
    says: "You take a model that works on a laptop and keep it working for real users: training again, releases, monitoring." },
  { id: "aiops", name: "AIOps engineer", aka: ["AI for IT operations"], mix: ["sysadmin", "ml-engineer"], match: /\bai ?ops\b|ai for it operations/i,
    says: "You use AI on logs and alerts to find a breakdown early. The systems are the job, and AI is the tool. In MLOps it is the other way round." },
  { id: "llmops", name: "LLMOps engineer", aka: ["AI platform engineer"], mix: ["ai-engineer", "devops"], match: /\bllm ?ops\b|\bai platform engineer/i,
    says: "You run apps built on language models: cost, speed, quality checks and safe releases." },
  { id: "edge-ai", name: "Edge AI engineer", aka: ["TinyML engineer", "Embedded AI engineer"], mix: ["embedded", "ml-engineer"], match: /\bedge ai\b|tiny ?ml|embedded (ai|ml)|(ai|ia) embarqu/i,
    says: "You make a model small and fast enough to run inside a camera, a car or a sensor." },
  { id: "vision", name: "Computer vision engineer", aka: ["NLP engineer", "Deep learning engineer"], mix: ["ml-engineer", "data-scientist"], match: /computer vision|vision par ordinateur|\bnlp\b|deep learning/i,
    says: "You train models on one kind of data, images or text, and measure how often they are right." },
  { id: "ai-automation", name: "AI automation engineer", aka: ["AI integration engineer", "RPA developer"], mix: ["low-code", "ai-engineer"], match: new RegExp(String.raw`\b${ai}\b(?!.*network).*\bautomati|\bautomati\w*(?!.*network).*\b${ai}\b|(intelligence artificielle|ai-powered).*automati|\brpa\b`, "i"),
    says: "You connect the tools a company already has, and let AI do the repeated office work." },
  { id: "applied-ai", name: "Applied AI engineer", aka: ["GenAI engineer", "LLM engineer", "Agentic AI engineer"], mix: ["ai-engineer", "backend"], match: new RegExp(String.raw`applied (ai|ia)|\b(ai|ia) applied|\bgen ?(ai|ia)\b|\bllm (engineer|developer)|agentic|\bai agents?\b|prompt engineer`, "i"),
    says: "You build features on top of models that already exist: agents, search in documents, assistants. You rarely train a model yourself." },
  { id: "data-ai", name: "Data & AI engineer", aka: ["AI data engineer"], mix: ["data-engineer", "ai-engineer"], match: /\bdata (&|and|et) (ai|ia)\b|\b(ai|ia) (&|and|et) data\b|\b(ai|ia) data engineer/i,
    says: "You prepare the data first, then use it in AI features. Most of the days are data work." },
  { id: "ai-software", name: "AI software engineer", aka: ["Software engineer, AI", "AI full-stack engineer"], mix: ["fullstack", "ai-engineer"], match: /\b(ai|ia)\b.*\b(software|full[- ]?stack|product)\b.*engineer|software engineer.*\b(ai|ia|llm)\b|d[ée]veloppeu\w* .*\b(ai|ia)\b/i,
    says: "A software job first. You build normal apps, and some of their features call an AI model." },
  { id: "devsecops", name: "DevSecOps engineer", aka: ["Cloud security engineer"], mix: ["devops", "security"], match: /dev ?sec ?ops|(cloud|application) security engineer/i,
    says: "You put the security checks inside the release pipeline, so a problem is found before users meet it." },
  { id: "sre", name: "Site reliability engineer", aka: ["SRE", "Observability engineer"], mix: ["devops", "sysadmin"], match: /site reliability|\bsre\b|observabil/i,
    says: "You keep a service up: measure it, get the alert, fix it, and make sure it doesn't happen twice." },
  { id: "net-automation", name: "Network automation engineer", aka: ["NetDevOps engineer"], mix: ["network", "devops"], match: /(automation|ai)[- ]driven (ip )?network|network automation|net ?dev ?ops/i,
    says: "You set up networks with code instead of typing on each machine." },
  { id: "platform", name: "Platform engineer", aka: ["Infrastructure engineer", "Cloud DevOps engineer"], mix: ["devops", "cloud"], match: /platform engineer|infrastructure engineer|cloud ?(&|and|et|\/)? ?dev ?ops|dev ?ops ?(&|and|et|\/|-|–)? ?(cloud|azure|aws)/i,
    says: "You build what the other developers use every day: environments, pipelines, cloud accounts." },
  { id: "cloud-native", name: "Cloud-native developer", aka: ["Cloud software engineer"], mix: ["backend", "cloud"], match: /cloud[- ]native|cloud (software|application) (engineer|developer)|cloud (&|and|et) microservices|(azure|aws|gcp) back[- ]?end|back[- ]?end.*(azure|aws|gcp)/i,
    says: "You write the server side, and you also choose the cloud services it runs on." },
  { id: "sil-hil", name: "SIL / HIL test engineer", aka: ["ADAS validation engineer"], mix: ["validation", "embedded"], match: /\b(sil|hil)\b|\badas\b/i,
    says: "You test the software of a car or a plane against a simulated machine before the real one." },
  { id: "sdet", name: "SDET", aka: ["Test automation engineer", "Quality engineer"], mix: ["qa", "backend"], match: /\bsdet\b|software (development )?engineer in test|quality engineer|(test|testing) automation|automation testing/i,
    says: "A developer whose product is the tests: they run alone and stop a bad release." },
  { id: "analytics", name: "Analytics engineer", aka: ["BI engineer"], mix: ["data-analyst", "data-engineer"], match: /analytics engineer|\bbi (engineer|developer)|d[ée]veloppeu\w* bi\b/i,
    says: "You turn raw tables into clean ones that analysts can trust, mostly in SQL." },
  { id: "solutions", name: "Solutions engineer", aka: ["Solutions architect", "Pre-sales engineer"], mix: ["cloud", "business-apps"], match: /solutions? (engineer|architect)|architecte (de )?solutions?|pre-?sales|avant-vente/i,
    says: "You show a client how the product solves their problem, and you draw how it fits what they have." },
  { id: "technico-functional", name: "Technico-functional consultant", aka: ["Consultant technico-fonctionnel"], mix: ["business-apps", "low-code"], match: /techni\w+[- ]f[ou]n\w*ction\w+/i,
    says: "Half meetings, half settings: you write down what the client needs, then set up SAP, Salesforce or Dynamics to do it." },
  { id: "itsm", name: "ITSM / ITOM specialist", aka: ["ServiceNow specialist"], mix: ["it-support", "low-code"], match: /\bitsm\b|\bitom\b|servicenow/i,
    says: "You set up the tool where a company's IT requests and breakdowns are followed." },
  { id: "robotics", name: "Robotics engineer", aka: ["Robotics software engineer"], mix: ["embedded", "systems"], match: /roboti/i,
    says: "You write the code between the sensors and the motors, where being late is a bug." },
  { id: "product-engineer", name: "Product engineer", aka: ["Founding engineer"], mix: ["fullstack", "frontend"], match: /(product|founding) engineer/i,
    says: "You own a feature from the idea to the users, and you decide with them what to build next." },
  { id: "software-engineer", name: "Software engineer", aka: ["Software developer", "Ingénieur logiciel"], mix: ["backend", "fullstack"], match: /software (engineer|developer|development)|ing[ée]nieur\w* (logiciel|d[ée]veloppement)|d[ée]veloppeu\w* logiciel/i,
    says: "The widest name of all. The skills in the offer tell you which part you will build." },
];
export const jobNameById = (id: string | null | undefined) => jobNames.find((one) => one.id === id);
export const jobNameIn = (title: string): JobName | null => jobNames.find((one) => one.match.test(title)) ?? null;
/** The names companies use for these roles together, in any order. */
export const namesFor = (mix: readonly string[]) => jobNames.filter((one) => one.mix.length === mix.length && one.mix.every((id) => mix.includes(id)));

/** What to learn for a mix: skills both roles miss first, because they count twice, then one from each side in turn. */
export function learnFirst(mix: readonly { next: readonly { skill: string; again: boolean }[] }[], limit = 4): { skill: string; both: boolean }[] {
  const fresh = mix.map((role) => role.next.filter((step) => !step.again).map((step) => step.skill)), both = fresh.length > 1 ? fresh[0].filter((skill) => fresh[1].includes(skill)) : [];
  const turns = Array.from({ length: Math.max(0, ...fresh.map((list) => list.length)) }, (_, i) => fresh.map((list) => list[i])).flat().filter(Boolean);
  return [...new Set([...both, ...turns])].slice(0, limit).map((skill) => ({ skill, both: both.includes(skill) }));
}
