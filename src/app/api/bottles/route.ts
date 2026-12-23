import { bottleSchema } from "@/models/Bottle";
import { confirmBottle } from "@/server/bottles";
import { readBody, requireSession, sendError, sendStock } from "@/server/http";
import { NextRequest } from "next/server";

export const POST = async (request: NextRequest) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const bottle = await readBody(request, bottleSchema);
  if (!bottle) return sendError(400, "Cette bouteille n'est pas valide.");
  confirmBottle(bottle);
  return sendStock();
};
