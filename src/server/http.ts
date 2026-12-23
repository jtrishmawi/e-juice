import { NextRequest } from "next/server";
import { z } from "zod/v4";
import { isConnected, SESSION_COOKIE } from "./session";
import { listVials } from "./vials";

const HEADERS = { "Cache-Control": "no-store" };

export const sendError = (status: number, error: string) =>
  Response.json({ error }, { status, headers: HEADERS });

/** Every change answers with the whole list, which the screen then shows. */
export const sendVials = () =>
  Response.json({ vials: listVials() }, { headers: HEADERS });

/** Missing when the body is not what the schema expects. */
export const readBody = async <Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema
) => {
  try {
    return schema.safeParse(await request.json()).data;
  } catch {
    return undefined;
  }
};

/** Nothing about the vials goes out, or in, without the password. */
export const requireSession = (request: NextRequest) =>
  isConnected(request.cookies.get(SESSION_COOKIE)?.value)
    ? undefined
    : sendError(401, "Connectez-vous pour voir vos arômes.");

/** For routes under `[id]`. */
export type VialContext = { params: Promise<{ id: string }> };

export const answerForVial = (exists: boolean) =>
  exists ? sendVials() : sendError(404, "Ce flacon n'existe plus.");
