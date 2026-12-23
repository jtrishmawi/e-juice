import { vialSchema } from "@/models/Vial";
import {
  answerForVial,
  readBody,
  requireSession,
  sendError,
  VialContext,
} from "@/server/http";
import { deleteVial, updateVial } from "@/server/vials";
import { NextRequest } from "next/server";

export const PUT = async (request: NextRequest, { params }: VialContext) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const vial = await readBody(request, vialSchema);
  if (!vial) return sendError(400, "Ce flacon n'est pas valide.");
  return answerForVial(updateVial(Number((await params).id), vial));
};

export const DELETE = async (request: NextRequest, { params }: VialContext) =>
  requireSession(request) ??
  answerForVial(deleteVial(Number((await params).id)));
