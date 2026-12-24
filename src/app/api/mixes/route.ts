import { mixRequestSchema } from "@/models/Mix";
import { readBody, requireSession, sendError, sendJson } from "@/server/http";
import { getMixSearch, startMixSearch } from "@/server/mixes";
import { NextRequest } from "next/server";

export const GET = async (request: NextRequest) =>
  requireSession(request) ?? sendJson({ search: getMixSearch() });

export const POST = async (request: NextRequest) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const wanted = await readBody(request, mixRequestSchema);
  if (!wanted) return sendError(400, "Cet arôme n'est pas valide.");
  startMixSearch(wanted.flavor);
  return sendJson({ search: getMixSearch() });
};
