import { vialSchema } from "@/models/Vial";
import { readBody, requireSession, sendError, sendVials } from "@/server/http";
import { addVial } from "@/server/vials";
import { NextRequest } from "next/server";

export const GET = async (request: NextRequest) =>
  requireSession(request) ?? sendVials();

export const POST = async (request: NextRequest) => {
  const refusal = requireSession(request);
  if (refusal) return refusal;

  const vial = await readBody(request, vialSchema);
  if (!vial) return sendError(400, "Ce flacon n'est pas valide.");
  addVial(vial);
  return sendVials();
};
