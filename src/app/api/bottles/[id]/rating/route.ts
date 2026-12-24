import { bottleRatingSchema } from "@/models/Rating";
import {
  answerForBottle,
  IdContext,
  readBody,
  requireSession,
  sendError,
} from "@/server/http";
import { rateBottle } from "@/server/ratings";
import { NextRequest } from "next/server";

export const PUT = async (request: NextRequest, { params }: IdContext) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const body = await readBody(request, bottleRatingSchema);
  if (!body) return sendError(400, "Cet avis n'est pas valide.");
  return answerForBottle(rateBottle(Number((await params).id), body.rating));
};
