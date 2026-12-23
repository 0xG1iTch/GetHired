import type { Job, Match } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";

/** The same count, in the same words, on the list, Companies and the job page. Demo people never read as real ones (PROD-06). */
export function PlacementLine({ match: { job, placement } }: { match: { job: Pick<Job, "field" | "isFictional">; placement: Match["placement"] } }) {
  const field = fieldLabels[job.field];
  return (
    <p className="text-muted-foreground">
      {!placement.visible ? "1337 students here: limited shared history"
        : job.isFictional ? `Fictional example: ${placement.count} students worked here in ${field}`
        : `${placement.count} from 1337 worked here in ${field} (self-reported, last 3 years)`}
    </p>
  );
}
