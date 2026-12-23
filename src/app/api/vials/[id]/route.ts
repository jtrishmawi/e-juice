import { vialChangeSchema } from "@/models/Vial";
import {
  answerForVial,
  readBody,
  requireSession,
  sendError,
  IdContext,
} from "@/server/http";
import { deleteVial, updateVial } from "@/server/vials";
import { NextRequest } from "next/server";

export const PUT = async (request: NextRequest, { params }: IdContext) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const vial = await readBody(request, vialChangeSchema);
  if (!vial) return sendError(400, "Ce flacon n'est pas valide.");
  return answerForVial(updateVial(Number((await params).id), vial));
};

export const DELETE = async (request: NextRequest, { params }: IdContext) =>
  requireSession(request) ??
  answerForVial(deleteVial(Number((await params).id)));
