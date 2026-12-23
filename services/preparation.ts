// M2/M5: role and chat use the same approved revisions, skills and citations.
import { type Match, type PublicStory, type Viewer } from "@/lib/contracts";
import { community } from "./community";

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
  const gap = match.missing[0];
  const skill = gap ?? match.met[0]?.skill ?? job.tasks[0];
  const action = gap
    ? `Build a small example using ${gap}. Show one working case and one failure case, then explain how you tested both.`
    : skill ? `Walk through a project using ${skill}. Explain your own contribution, one trade-off and a test that caught a mistake.`
    : "Ask which technical tasks matter most before choosing an exercise.";
  const why = gap ? `The listing asks for ${gap}. Your confirmed evidence does not cover it yet.`
    : skill ? "This draws on a skill or task in the listing." : "The listing gives too little detail to target a skill.";
  const story = stories.find(s => s.engagement === job.engagement && s.themes.length);
  if (story) sources.push({ kind: "story", id: story.id, href: href + "#story-" + encodeURIComponent(story.id) });
  return { stories, unavailable, practice: {
    jobId: job.id, isFictional: job.isFictional, action, why, sources,
    communityTip: story ? { theme: story.themes[0], revision: story.revision, year: story.year } : null,
  }};
}
