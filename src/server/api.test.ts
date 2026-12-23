import type { Vial } from "@/models/Vial";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PASSWORD = "correct horse";
const START = new Date("2026-12-24T12:00:00Z");
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const FRAISE = {
  name: "Fraise",
  brand: "Kung Fruits",
  size: 30,
  remaining: 12,
  dosage: 14,
  vg_percentage: 50,
};

let folder: string;

/** Loads the server again, as a restart or a new version does. */
const start = async () => {
  vi.resetModules();
  return {
    session: await import("@/app/api/session/route"),
    vials: await import("@/app/api/vials/route"),
    vial: await import("@/app/api/vials/[id]/route"),
    purchase: await import("@/app/api/vials/[id]/purchase/route"),
    stop: (await import("./database")).getDatabase,
  };
};

let server: Awaited<ReturnType<typeof start>>;

const request = (method: string, body?: unknown, cookie = "") =>
  new NextRequest("http://localhost/api", {
    method,
    headers: { cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const forVial = (id: number | string) => ({
  params: Promise.resolve({ id: String(id) }),
});

const tryLogin = (password: string) =>
  server.session.POST(request("POST", { password }));

/** Returns the cookie the browser would send back. */
const connect = async () => {
  const response = await tryLogin(PASSWORD);
  expect(response.status).toBe(204);
  return response.headers.get("set-cookie")!.split(";")[0];
};

const listWith = async (cookie: string) => {
  const response = await server.vials.GET(request("GET", undefined, cookie));
  expect(response.status).toBe(200);
  return ((await response.json()) as { vials: Vial[] }).vials;
};

const statusWith = async (cookie: string) =>
  (await server.vials.GET(request("GET", undefined, cookie))).status;

const add = async (cookie: string, vial: unknown) =>
  (await server.vials.POST(request("POST", vial, cookie))).status;

beforeEach(async () => {
  vi.useFakeTimers({ now: START, toFake: ["Date"] });
  folder = mkdtempSync(join(tmpdir(), "juice-"));
  vi.stubEnv("DATABASE_PATH", join(folder, "new", "juice.db"));
  vi.stubEnv("APP_PASSWORD", PASSWORD);
  server = await start();
});

afterEach(() => {
  server.stop().close();
  rmSync(folder, { recursive: true, force: true });
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("session", () => {
  it("refuses everything without the password", async () => {
    const cookie = await connect();
    await add(cookie, FRAISE);
    const [{ id }] = await listWith(cookie);

    for (const wrong of ["", "session=", "session=made-up"]) {
      const responses = [
        await server.vials.GET(request("GET", undefined, wrong)),
        await server.vials.POST(request("POST", FRAISE, wrong)),
        await server.vial.PUT(request("PUT", FRAISE, wrong), forVial(id)),
        await server.vial.DELETE(
          request("DELETE", undefined, wrong),
          forVial(id)
        ),
        await server.purchase.POST(
          request("POST", undefined, wrong),
          forVial(id)
        ),
      ];
      for (const response of responses) {
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: expect.any(String) });
      }
    }
    expect(await listWith(cookie)).toEqual([{ ...FRAISE, id }]);
  });

  it("refuses a wrong password", async () => {
    for (const password of ["", "Correct horse", `${PASSWORD} `]) {
      const response = await tryLogin(password);
      expect(response.status).toBe(401);
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    expect((await server.session.POST(request("POST", {}))).status).toBe(400);
    expect((await server.session.POST(request("POST"))).status).toBe(400);
  });

  it("refuses everyone when the server has no password", async () => {
    for (const missing of ["", undefined]) {
      vi.stubEnv("APP_PASSWORD", missing);
      expect((await tryLogin("")).status).toBe(503);
      expect((await tryLogin("undefined")).status).toBe(503);
    }
  });

  it("blocks for 15 minutes after 5 wrong passwords", async () => {
    const connected = await connect();
    for (let i = 0; i < 4; i++) await tryLogin("wrong");
    vi.setSystemTime(START.getTime() + 10 * MINUTE);
    expect((await tryLogin("wrong")).status).toBe(401);

    expect((await tryLogin(PASSWORD)).status).toBe(429);
    vi.setSystemTime(START.getTime() + 25 * MINUTE - 1);
    expect((await tryLogin(PASSWORD)).status).toBe(429);
    expect(await statusWith(connected)).toBe(200);

    vi.setSystemTime(START.getTime() + 25 * MINUTE);
    expect((await tryLogin("wrong")).status).toBe(401);
    expect((await tryLogin(PASSWORD)).status).toBe(204);
  });

  it("does not block 5 wrong passwords spread over time", async () => {
    for (let i = 0; i < 6; i++) {
      vi.setSystemTime(START.getTime() + i * 4 * MINUTE);
      expect((await tryLogin("wrong")).status).toBe(401);
    }
    expect((await tryLogin(PASSWORD)).status).toBe(204);
  });

  it("keeps a device connected for 90 days", async () => {
    const response = await tryLogin(PASSWORD);
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toMatch(/Max-Age=7776000/i);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);

    const session = cookie.split(";")[0];
    vi.setSystemTime(START.getTime() + 89 * DAY);
    expect(await statusWith(session)).toBe(200);
    vi.setSystemTime(START.getTime() + 91 * DAY);
    expect(await statusWith(session)).toBe(401);
  });

  it("disconnects one device only", async () => {
    const phone = await connect();
    const computer = await connect();

    const response = await server.session.DELETE(
      request("DELETE", undefined, phone)
    );

    expect(response.headers.get("set-cookie")).toMatch(/^session=;/);
    expect(await statusWith(phone)).toBe(401);
    expect(await statusWith(computer)).toBe(200);
  });

  it("disconnects every device when the password changes", async () => {
    const cookie = await connect();
    vi.stubEnv("APP_PASSWORD", "another one");
    expect(await statusWith(cookie)).toBe(401);
  });
});

describe("vials", () => {
  it("shows the same vials on every device, even after a restart", async () => {
    const phone = await connect();
    expect(await add(phone, FRAISE)).toBe(200);
    const computer = await connect();
    const vials = await listWith(computer);
    expect(vials).toEqual([{ ...FRAISE, id: expect.any(Number) }]);

    server.stop().close();
    server = await start();

    expect(await listWith(phone)).toEqual(vials);
  });

  it("takes a new vial as full, with 50 % of VG", async () => {
    const cookie = await connect();
    await add(cookie, { name: " Citron ", size: 10, dosage: 12.5 });
    expect(await listWith(cookie)).toMatchObject([
      { name: "Citron", brand: "", remaining: 10, vg_percentage: 50 },
    ]);
  });

  it("refuses values that make no sense", async () => {
    const cookie = await connect();
    for (const wrong of [
      { remaining: 31 },
      { remaining: -1 },
      { remaining: "12" },
      { remaining: null },
      { size: 0 },
      { dosage: 0 },
      { dosage: 101 },
      { vg_percentage: 101 },
      { name: "  " },
    ]) {
      expect(await add(cookie, { ...FRAISE, ...wrong })).toBe(400);
    }
    expect(await add(cookie, undefined)).toBe(400);
    expect(await listWith(cookie)).toEqual([]);

    await add(cookie, FRAISE);
    const [{ id }] = await listWith(cookie);
    const response = await server.vial.PUT(
      request("PUT", { ...FRAISE, remaining: 31 }, cookie),
      forVial(id)
    );
    expect(response.status).toBe(400);
    expect(await listWith(cookie)).toEqual([{ ...FRAISE, id }]);
  });

  it("changes one vial only", async () => {
    const cookie = await connect();
    await add(cookie, FRAISE);
    await add(cookie, FRAISE);
    const [first, second] = await listWith(cookie);

    await server.vial.PUT(
      request("PUT", { ...FRAISE, name: "Fraise des bois", remaining: 8 }, cookie),
      forVial(first.id)
    );

    expect(await listWith(cookie)).toEqual([
      { ...first, name: "Fraise des bois", remaining: 8 },
      second,
    ]);
  });

  it("buys a flavor again as a separate full vial", async () => {
    const cookie = await connect();
    await add(cookie, { ...FRAISE, remaining: 8, vg_percentage: 30 });
    const [{ id }] = await listWith(cookie);

    await server.purchase.POST(
      request("POST", undefined, cookie),
      forVial(id)
    );

    const vials = await listWith(cookie);
    expect(vials).toEqual([
      { ...FRAISE, remaining: 8, vg_percentage: 30, id },
      { ...FRAISE, remaining: 30, vg_percentage: 30, id: expect.any(Number) },
    ]);
    expect(vials[1].id).not.toBe(id);
  });

  it("deletes a vial, and says when it is already gone", async () => {
    const cookie = await connect();
    await add(cookie, FRAISE);
    await add(cookie, { ...FRAISE, name: "Citron" });
    const [{ id }] = await listWith(cookie);
    const remove = (target: number | string) =>
      server.vial.DELETE(
        request("DELETE", undefined, cookie),
        forVial(target)
      );

    expect((await remove(id)).status).toBe(200);
    expect((await listWith(cookie)).map(({ name }) => name)).toEqual([
      "Citron",
    ]);

    for (const gone of [id, "abc", "1 OR 1=1"]) {
      expect((await remove(gone)).status).toBe(404);
    }
    const update = await server.vial.PUT(
      request("PUT", FRAISE, cookie),
      forVial(id)
    );
    expect(update.status).toBe(404);
    expect(await listWith(cookie)).toHaveLength(1);
  });
});
