import { readBody, sendError } from "@/server/http";
import {
  login,
  logout,
  SESSION_COOKIE,
  SESSION_DURATION,
} from "@/server/session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";

const ERRORS = {
  "no-password-set": {
    status: 503,
    message: "Aucun mot de passe n'est réglé sur le serveur.",
  },
  "wrong-password": { status: 401, message: "Mot de passe incorrect." },
  blocked: {
    status: 429,
    message: "Trop d'essais. Réessayez dans 15 minutes.",
  },
};

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

export const POST = async (request: NextRequest) => {
  const body = await readBody(request, z.object({ password: z.string() }));
  if (!body) return sendError(400, "Saisissez le mot de passe.");

  const result = login(body.password);
  if ("error" in result) {
    const { status, message } = ERRORS[result.error];
    return sendError(status, message);
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, result.token, {
    ...COOKIE_OPTIONS,
    maxAge: SESSION_DURATION / 1000,
  });
  return response;
};

export const DELETE = async (request: NextRequest) => {
  logout(request.cookies.get(SESSION_COOKIE)?.value);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  return response;
};
