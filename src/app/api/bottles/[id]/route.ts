import { cancelBottle } from "@/server/bottles";
import {
  IdContext,
  requireSession,
  sendError,
  sendStock,
} from "@/server/http";
import { NextRequest } from "next/server";

export const DELETE = async (request: NextRequest, { params }: IdContext) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  return cancelBottle(Number((await params).id))
    ? sendStock()
    : sendError(404, "Cette bouteille n'existe plus.");
};
