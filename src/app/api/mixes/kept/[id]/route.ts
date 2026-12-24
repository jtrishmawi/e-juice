import { IdContext, requireSession, sendError, sendStock } from "@/server/http";
import { removeKeptMix } from "@/server/kept-mixes";
import { NextRequest } from "next/server";

export const DELETE = async (request: NextRequest, { params }: IdContext) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  return removeKeptMix(Number((await params).id))
    ? sendStock()
    : sendError(404, "Ce mélange n'est plus dans la liste.");
};
