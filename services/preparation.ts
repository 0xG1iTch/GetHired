// M2/M5: role and chat use the same approved revisions, skills and citations.
import { type Match, type PublicStory, type Viewer } from "@/lib/contracts";
import { skillLabel, skillsShownBy } from "@/lib/skills";
import { WEIGHTS } from "@/lib/fit";
import { community } from "./community";
import { exercise } from "./exercises";

export async function prepareRole(viewer: Viewer, match: Match) {
  const { job } = match;
  const href = `/opportunities/${encodeURIComponent(job.id)}`;
  const sources = [{ kind: "job", id: job.id, href }];
  let stories: PublicStory[] = [];
  let unavailable = false;
  try {
    stories = await community.getExperiences(viewer, job.companyId, job.field);
  } catch {
    unavailable = true;
  }
  // The missing skill that raises the fit most, so this exercise and "What would raise your score" agree.
  const worth = (skill: string) => skillsShownBy(skill).reduce((sum, s) => sum + (match.missing.includes(s) ? WEIGHTS.skills / job.requiredSkills.length : 0) + (job.tasks.includes(s) ? WEIGHTS.evidence / job.tasks.length : 0), 0);
  const gap = match.missing.toSorted((a, b) => worth(b) - worth(a)).at(0);
  const skill = gap ?? match.met[0]?.skill ?? job.tasks[0];
  const action = gap
    ? `${exercise(gap)} Show one working case and one failure case, and explain how you tested both.`
    : skill ? `Pick a project where you used ${skillLabel(skill)}. Explain what you built yourself, one choice you had to weigh, and a test that caught a mistake.`
    : "Ask the employer which technical tasks matter most, then pick an exercise.";
  const why = gap ? `The listing asks for ${skillLabel(gap)}, and none of your confirmed skills shows it yet.`
    : skill ? "The listing names this, and you already have a project to talk about." : "The listing says too little to choose a skill.";
  const story = stories.find(s => s.engagement === job.engagement && s.themes.length);
  if (story) sources.push({ kind: "story", id: story.id, href: href + "#story-" + encodeURIComponent(story.id) });
  return { stories, unavailable, practice: {
    jobId: job.id, isFictional: job.isFictional, action, why, sources,
    communityTip: story ? { theme: story.themes[0], revision: story.revision, year: story.year } : null,
  }};
}
