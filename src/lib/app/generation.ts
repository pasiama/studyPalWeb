import { api } from "./client";

const PAUSE = 3000;
const LIMIT = 3 * 60_000;

/**
 * Waits for the AI to finish writing a quiz's questions. Resolves to the number written.
 * The backend removes the empty quiz when it fails, so a failure means starting again.
 */
export async function waitForQuestions(quizId: string, signal?: AbortSignal): Promise<number> {
  const until = Date.now() + LIMIT;
  while (Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
    if (signal?.aborted) return 0;
    const { data } = await api<{ data: { status: string; count?: number } }>(`/quizzes/${quizId}/generation-status`, { signal });
    if (data.status === "DONE") return data.count ?? 0;
  }
  throw new Error("timeout");
}
