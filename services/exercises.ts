// Concrete, repeatable exercises for the canonical M3 skills. These are practice
// suggestions, never employer requirements or claims about an interview.
import { skillLabel } from "@/lib/skills";

const exercises: [string[], string][] = [
  [["http","rest-api","api-endpoints"],"Implement a paginated job search endpoint. Return a helpful error for an invalid cursor."],
  [["sql","database-queries"],"Join applications to roles, count applications per company and include companies with no applications. Compare query plans before and after adding an index."],
  [["docker","containers"],"Package an API and database together. Verify data survives a container restart."],
  [["auth"],"Build a private notes endpoint. Test anonymous requests and an attempt to read a different test user's note."],
  [["testing","ui-testing"],"Write a regression test for a failed save. Reproduce it, fix it and show the test passing."],
  [["c","cpp","memory-management","parsing"],"Parse a CSV file with quoted fields. Check malformed input and demonstrate clean resource handling."],
  [["concurrency","processes"],"Implement a bounded worker queue. Verify that parallel workers process each item exactly once."],
  [["networking"],"Build a local echo client and server. Handle partial reads and a disconnected peer."],
  [["performance"],"Benchmark a search on 10,000 fictional rows. Profile the slowest step and measure your improvement."],
  [["ci-cd","automation","deployment"],"Create a pipeline that runs checks and deploys a local preview only after they pass. Demonstrate rollback."],
  [["linux","monitoring"],"Run a local service, measure response latency and show how a failed health check is detected."],
  [["react","typescript","ui-components","client-state"],"Build a typed search component. Handle loading, empty results and responses arriving out of order."],
  [["forms","css","accessibility"],"Create a responsive form with keyboard navigation and accessible field errors. Verify focus after an invalid submission."],
];
export function exercise(skill: string) {
  return exercises.find(([skills]) => skills.includes(skill))?.[1] ?? `Build one small example with ${skillLabel(skill)}.`;
}
