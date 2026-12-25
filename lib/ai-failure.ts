// Records that the AI failed, so an outage or an empty credit is visible in the server logs.
// Type and status only: a provider's message can quote the student's question (ARCH-70).
export function logAiFailure(where: "chat" | "practice" | "skill-suggestions" | "story-search" | "listing" | "plan" | "cv-project", error: unknown) {
  // The AI SDK wraps the real cause when its retries run out.
  const wrapped = error as { lastError?: unknown } | null | undefined;
  const cause = (wrapped?.lastError ?? error) as { name?: unknown; code?: unknown; statusCode?: unknown } | null | undefined;
  console.error("ai-failure", JSON.stringify({ where, type: cause?.name, code: cause?.code, status: cause?.statusCode }));
}
