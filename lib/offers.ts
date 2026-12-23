// Offers students add. Private first, public only after a reviewer checks them.
export const OWN_SOURCE = "my-offers";
export const SHARED_SOURCE = "added-by-students";
export const offerRefusals = ["The link doesn't open this offer", "The offer is closed", "It isn't in Morocco", "The details don't match the listing", "We already have it", "It doesn't look like a real job"] as const;
export const companyRefusals = ["We can't find this company", "It isn't a company", "It doesn't hire in Morocco", "The link doesn't open its site"] as const;
/** Usual words for a company's sector. Someone may write another one. */
export const sectors = ["IT services", "Software and startups", "Software and security", "Consulting", "Engineering", "Telecom and networks", "Finance and payments", "Automotive and industry", "Energy and environment", "Retail and consumer", "Health", "Research and education"] as const;
export type Submission = { status: "private" | "waiting" | "published" | "refused"; reason: string | null };
/** For these offers we know the day a student added them, not the day the employer posted them. */
export const byStudent = (sourceId: string) => sourceId === OWN_SOURCE || sourceId === SHARED_SOURCE;
