import { z } from "zod/v4";

const DEFAULT_URL = "https://api.lab.keyof.dev";

/** The one that searches the web. */
const AGENT = "research";

const POLL_INTERVAL = 3000;
const REQUEST_TIMEOUT = 15_000;
/** The agent opens several pages, on a machine shared with other work. */
const RUN_TIMEOUT = 15 * 60 * 1000;
const MAX_FAILED_POLLS = 5;

/** Its message is shown on the screen. */
export class KeyofError extends Error {}

const UNREACHABLE = "L'IA ne répond pas. Réessayez plus tard.";
export const UNUSABLE = "L'IA a donné une réponse inutilisable. Réessayez.";

const createdSchema = z.object({ id: z.string().regex(/^[\w-]+$/) });

const runSchema = z.object({
  status: z.string(),
  output: z.string().nullish(),
});

const wait = (delay: number) =>
  new Promise((resolve) => setTimeout(resolve, delay));

const call = async (path: string, body?: unknown): Promise<unknown> => {
  const token = process.env.KEYOF_TOKEN;
  if (!token) {
    throw new KeyofError("L'IA n'est pas configurée sur le serveur.");
  }

  let response;
  try {
    const url = process.env.KEYOF_API_URL || DEFAULT_URL;
    response = await fetch(url.replace(/\/+$/, "") + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      // The token must not follow to another address.
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (response.ok) return await response.json();
  } catch (error) {
    console.error("Keyof:", error);
    throw new KeyofError(UNREACHABLE);
  }

  console.error(`Keyof: ${response.status} on ${path}`);
  throw new KeyofError(
    response.status === 401 || response.status === 403
      ? "L'IA refuse le jeton du serveur."
      : UNREACHABLE
  );
};

/** Follows the run until it ends. */
const waitForRun = async (path: string) => {
  const deadline = Date.now() + RUN_TIMEOUT;
  let failedPolls = 0;
  while (Date.now() < deadline) {
    await wait(POLL_INTERVAL);
    let content;
    try {
      content = await call(path);
      failedPolls = 0;
    } catch (error) {
      if (++failedPolls >= MAX_FAILED_POLLS) throw error;
      continue;
    }

    const run = runSchema.safeParse(content).data;
    if (run?.status === "completed") return run.output ?? "";
    if (run?.status !== "submitted" && run?.status !== "working") {
      console.error(`Keyof: ${path} ended as ${run?.status}`);
      throw new KeyofError(UNREACHABLE);
    }
  }
  throw new KeyofError(UNREACHABLE);
};

/** Agents add a code block, or notes, around the JSON they are asked for. */
const readJson = (text: string): unknown => {
  for (const { index: start } of text.matchAll(/\{\s*"/g)) {
    for (
      let end = text.lastIndexOf("}");
      end > start;
      end = text.lastIndexOf("}", end - 1)
    ) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        // The notes held a brace too.
      }
    }
  }
  return undefined;
};

/** Asks the agent for JSON. Can take minutes. */
export const askAgent = async <Schema extends z.ZodType>(
  input: string,
  schema: Schema
): Promise<z.output<Schema>> => {
  const created = createdSchema.safeParse(
    await call("/runs", { agent: AGENT, input })
  ).data;
  if (!created) throw new KeyofError(UNREACHABLE);

  const path = `/runs/${created.id}`;
  let output;
  try {
    output = await waitForRun(path);
  } catch (error) {
    // Nobody waits for it anymore.
    call(`${path}/cancel`, {}).catch(() => {});
    throw error;
  }

  const answer = schema.safeParse(readJson(output));
  if (!answer.success) {
    console.error(`Keyof: unusable answer from ${path}`);
    throw new KeyofError(UNUSABLE);
  }
  return answer.data;
};
