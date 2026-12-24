import { flavorRatingSchema } from "@/models/Rating";
import { readBody, requireSession, sendError, sendStock } from "@/server/http";
import { rateFlavor } from "@/server/ratings";
import { NextRequest } from "next/server";

/** Flavors have no id: several vials can hold the same one. */
export const PUT = async (request: NextRequest) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const body = await readBody(request, flavorRatingSchema);
  if (!body) return sendError(400, "Cet avis n'est pas valide.");
  rateFlavor(body.flavor, body.rating);
  return sendStock();
};
