import { keptMixesSchema } from "@/models/Mix";
import { readBody, requireSession, sendError, sendStock } from "@/server/http";
import { keepMixes } from "@/server/kept-mixes";
import { NextRequest } from "next/server";

export const POST = async (request: NextRequest) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const body = await readBody(request, keptMixesSchema);
  if (!body) return sendError(400, "Ce mélange n'est pas valide.");
  keepMixes(body.mixes);
  return sendStock();
};
