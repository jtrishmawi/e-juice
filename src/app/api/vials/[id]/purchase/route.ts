import { answerForVial, requireSession, VialContext } from "@/server/http";
import { buyVialAgain } from "@/server/vials";
import { NextRequest } from "next/server";

export const POST = async (request: NextRequest, { params }: VialContext) =>
  requireSession(request) ??
  answerForVial(buyVialAgain(Number((await params).id)));
