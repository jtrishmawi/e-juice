import { answerForVial, requireSession, IdContext } from "@/server/http";
import { buyVialAgain } from "@/server/vials";
import { NextRequest } from "next/server";

export const POST = async (request: NextRequest, { params }: IdContext) =>
  requireSession(request) ??
  answerForVial(buyVialAgain(Number((await params).id)));
