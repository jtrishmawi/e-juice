import { cancelBottle } from "@/server/bottles";
import { answerForBottle, IdContext, requireSession } from "@/server/http";
import { NextRequest } from "next/server";

export const DELETE = async (request: NextRequest, { params }: IdContext) =>
  requireSession(request) ??
  answerForBottle(cancelBottle(Number((await params).id)));
