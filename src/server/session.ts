import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getDatabase } from "./database";

export const SESSION_COOKIE = "session";

const DAY = 24 * 60 * 60 * 1000;
export const SESSION_DURATION = 90 * DAY;

const MAX_FAILED_LOGINS = 5;
const FAILED_LOGINS_PERIOD = 15 * 60 * 1000;

const getPassword = () => process.env.APP_PASSWORD;

/** Keyed with the password, so that changing it ends every session. */
const hashToken = (token: string, password: string) =>
  createHmac("sha256", password).update(token).digest("hex");

/** Hashed first, as only values of the same length can be compared. */
const isSame = (a: string, b: string) => {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
};

/**
 * For everyone at once: the address of a visitor can be forged, and only one
 * person uses the site. Devices already connected are not affected.
 */
const isBlocked = (now: number) => {
  const failures = getDatabase()
    .prepare("SELECT failed_at FROM failed_logins ORDER BY failed_at DESC LIMIT ?")
    .all(MAX_FAILED_LOGINS)
    .map(({ failed_at }) => Number(failed_at));
  if (failures.length < MAX_FAILED_LOGINS) return false;

  const last = failures[0];
  const first = failures[failures.length - 1];
  return (
    last - first <= FAILED_LOGINS_PERIOD && now - last < FAILED_LOGINS_PERIOD
  );
};

export type LoginResult =
  | { token: string }
  | { error: "no-password-set" | "wrong-password" | "blocked" };

export const login = (attempt: string): LoginResult => {
  const password = getPassword();
  if (!password) return { error: "no-password-set" };

  const database = getDatabase();
  const now = Date.now();
  if (isBlocked(now)) return { error: "blocked" };

  if (!isSame(attempt, password)) {
    database
      .prepare("INSERT INTO failed_logins (failed_at) VALUES (?)")
      .run(now);
    return { error: "wrong-password" };
  }

  const token = randomBytes(32).toString("base64url");
  database.exec("DELETE FROM failed_logins");
  database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  database
    .prepare("INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)")
    .run(hashToken(token, password), now + SESSION_DURATION);
  return { token };
};

export const isConnected = (token: string | undefined) => {
  const password = getPassword();
  if (!token || !password) return false;
  return !!getDatabase()
    .prepare("SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .get(hashToken(token, password), Date.now());
};

export const logout = (token: string | undefined) => {
  const password = getPassword();
  if (!token || !password) return;
  getDatabase()
    .prepare("DELETE FROM sessions WHERE token_hash = ?")
    .run(hashToken(token, password));
};
