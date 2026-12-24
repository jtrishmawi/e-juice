import type { Bottle } from "@/models/Bottle";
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
    bottles: await import("@/app/api/bottles/route"),
    bottle: await import("@/app/api/bottles/[id]/route"),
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

describe("bottles", () => {
  const KEY = "4b1c7a52-0d5e-4f0c-9a34-5f1d2c3b4a59";
  const OTHER_KEY = "9e2f6d1a-7c3b-4e8d-8f21-0a1b2c3d4e5f";
  const FLAVOR = 9.333333333333334;

  const bottle = (key = KEY, flavor = {}) => ({
    key,
    proposed_volume: 66.66666666666667,
    volume: 66.66666666666667,
    nicotine: 3,
    ingredients: [
      {
        kind: "flavor",
        name: "Fraise",
        brand: "Kung Fruits",
        volume: FLAVOR,
        is_from_stock: true,
        ...flavor,
      },
      {
        kind: "base",
        name: "Base",
        brand: "",
        volume: 47.333333333333336,
        is_from_stock: false,
      },
    ],
  });

  const confirm = async (cookie: string, body: unknown = bottle()) =>
    (await server.bottles.POST(request("POST", body, cookie))).status;

  const cancel = async (cookie: string, id: number) =>
    (
      await server.bottle.DELETE(
        request("DELETE", undefined, cookie),
        forVial(id)
      )
    ).status;

  const bottlesWith = async (cookie: string) => {
    const response = await server.vials.GET(request("GET", undefined, cookie));
    return ((await response.json()) as { bottles: Bottle[] }).bottles;
  };

  const remainingWith = async (cookie: string) =>
    (await listWith(cookie)).map(({ remaining }) => remaining);

  const addVials = async (cookie: string, ...remaining: number[]) => {
    for (const value of remaining) {
      await add(cookie, { ...FRAISE, remaining: value });
    }
  };

  it("needs the password", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    expect(await confirm("")).toBe(401);
    expect(await confirm(cookie)).toBe(200);
    const [{ id }] = await bottlesWith(cookie);
    expect(await cancel("", id)).toBe(401);
    expect(await bottlesWith(cookie)).toHaveLength(1);
  });

  it("keeps the bottle and takes the flavor from the stock", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    await add(cookie, { ...FRAISE, name: "Citron" });
    await confirm(cookie);

    expect(await remainingWith(cookie)).toEqual([20.67, 12]);
    expect(await bottlesWith(cookie)).toEqual([
      {
        id: expect.any(Number),
        key: KEY,
        confirmed_at: START.getTime(),
        proposed_volume: 66.66666666666667,
        volume: 66.66666666666667,
        nicotine: 3,
        is_proposed: false,
        rating: null,
        ingredients: [
          {
            kind: "flavor",
            name: "Fraise",
            brand: "Kung Fruits",
            volume: FLAVOR,
            finished_vials: 0,
          },
          {
            kind: "base",
            name: "Base",
            brand: "",
            volume: 47.333333333333336,
            finished_vials: 0,
          },
        ],
      },
    ]);
  });

  it("finishes the started vial first, and remembers it", async () => {
    const cookie = await connect();
    await addVials(cookie, 30, 6);
    await confirm(cookie);

    expect(await remainingWith(cookie)).toEqual([26.67, 0]);
    const [{ id, ingredients }] = await bottlesWith(cookie);
    expect(ingredients.map((one) => one.finished_vials)).toEqual([1, 0]);
    const [, started] = await listWith(cookie);
    expect(
      server
        .stop()
        .prepare("SELECT bottle_id FROM withdrawals WHERE vial_id = ? AND is_finished = 1")
        .get(started.id)
    ).toEqual({ bottle_id: id });
  });

  it("empties what is not enough, and gives back only that", async () => {
    const cookie = await connect();
    await addVials(cookie, 6);
    await confirm(cookie);
    expect(await remainingWith(cookie)).toEqual([0]);

    const [{ id }] = await bottlesWith(cookie);
    expect(await cancel(cookie, id)).toBe(200);
    expect(await remainingWith(cookie)).toEqual([6]);
    expect(await bottlesWith(cookie)).toEqual([]);
    expect(await cancel(cookie, id)).toBe(404);
    expect(await remainingWith(cookie)).toEqual([6]);
  });

  it("forgets who finished a vial that is not empty anymore", async () => {
    const cookie = await connect();
    await add(cookie, { ...FRAISE, size: 10, remaining: 10 });
    await confirm(cookie, bottle(KEY, { volume: 5 }));
    vi.setSystemTime(START.getTime() + DAY);
    await confirm(cookie, bottle(OTHER_KEY, { volume: 5 }));
    const finished = async () =>
      (await bottlesWith(cookie)).map((one) => one.ingredients[0].finished_vials);
    expect(await finished()).toEqual([1, 0]);

    const [, first] = await bottlesWith(cookie);
    await cancel(cookie, first.id);
    expect(await remainingWith(cookie)).toEqual([5]);
    expect(await finished()).toEqual([0]);
  });

  it("empties a vial for two ingredients of the same flavor", async () => {
    const cookie = await connect();
    await addVials(cookie, 6, 30);
    const { ingredients, ...rest } = bottle(KEY, { volume: 5 });
    await confirm(cookie, {
      ...rest,
      ingredients: [ingredients[0], ingredients[0]],
    });
    expect(await remainingWith(cookie)).toEqual([0, 26]);
    const [{ id }] = await bottlesWith(cookie);
    await cancel(cookie, id);
    expect(await remainingWith(cookie)).toEqual([6, 30]);
  });

  it("leaves what is left alone when a change does not mention it", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    await confirm(cookie);
    const [{ id }] = await listWith(cookie);
    const { remaining: _, ...others } = FRAISE;
    await server.vial.PUT(
      request("PUT", { ...others, dosage: 12 }, cookie),
      forVial(id)
    );
    expect(await listWith(cookie)).toEqual([
      { ...FRAISE, id, dosage: 12, remaining: 20.67 },
    ]);
  });

  it("counts the same confirmation once", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    expect(await confirm(cookie)).toBe(200);
    expect(await confirm(cookie)).toBe(200);
    expect(await bottlesWith(cookie)).toHaveLength(1);
    expect(await remainingWith(cookie)).toEqual([20.67]);
  });

  it("leaves the stock alone for a typed flavor", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    await confirm(cookie, bottle(KEY, { is_from_stock: false }));
    expect(await remainingWith(cookie)).toEqual([30]);
  });

  it("never fills a vial over its size, and ignores a deleted one", async () => {
    const cookie = await connect();
    await addVials(cookie, 6, 30);
    await confirm(cookie);
    const [started, full] = await listWith(cookie);
    await server.vial.DELETE(
      request("DELETE", undefined, cookie),
      forVial(started.id)
    );
    await server.vial.PUT(
      request("PUT", { ...FRAISE, remaining: 29 }, cookie),
      forVial(full.id)
    );

    const [{ id }] = await bottlesWith(cookie);
    expect(await cancel(cookie, id)).toBe(200);
    expect(await remainingWith(cookie)).toEqual([30]);
  });

  it("lists the most recent bottle first, even after a restart", async () => {
    const cookie = await connect();
    await confirm(cookie);
    vi.setSystemTime(START.getTime() + DAY);
    await confirm(cookie, bottle(OTHER_KEY));

    server.stop().close();
    server = await start();

    expect((await bottlesWith(cookie)).map(({ key }) => key)).toEqual([
      OTHER_KEY,
      KEY,
    ]);
  });

  it("refuses values that make no sense", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    for (const wrong of [
      { ...bottle(), key: "1" },
      { ...bottle(), volume: 0 },
      { ...bottle(), nicotine: -1 },
      { ...bottle(), ingredients: [] },
      bottle(KEY, { volume: -5 }),
      bottle(KEY, { volume: "9" }),
      bottle(KEY, { kind: "water" }),
    ]) {
      expect(await confirm(cookie, wrong)).toBe(400);
    }
    expect(await bottlesWith(cookie)).toEqual([]);
    expect(await remainingWith(cookie)).toEqual([30]);
  });

  it("remembers which ones were proposed by the AI", async () => {
    const cookie = await connect();
    await confirm(cookie, { ...bottle(), is_proposed: true });
    vi.setSystemTime(START.getTime() + DAY);
    await confirm(cookie, bottle(OTHER_KEY));
    expect(
      (await bottlesWith(cookie)).map(({ is_proposed }) => is_proposed)
    ).toEqual([false, true]);
  });

  it("upgrades a database that already holds bottles", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    await confirm(cookie);
    // As left by the version without mixes.
    server
      .stop()
      .exec(
        `DROP TABLE kept_mixes; DROP TABLE flavor_ratings; DROP TABLE tastes;
         ALTER TABLE bottles DROP COLUMN verdict;
         ALTER TABLE bottles DROP COLUMN comment;
         ALTER TABLE bottles DROP COLUMN is_proposed;
         PRAGMA user_version = 2`
      );
    server.stop().close();
    server = await start();

    expect(await remainingWith(cookie)).toEqual([20.67]);
    expect(await bottlesWith(cookie)).toMatchObject([
      { key: KEY, is_proposed: false, rating: null },
    ]);
  });

  it("upgrades a database that already holds vials", async () => {
    const cookie = await connect();
    await addVials(cookie, 30);
    // As left by the version without bottles.
    server
      .stop()
      .exec(
        "DROP TABLE kept_mixes; DROP TABLE flavor_ratings; DROP TABLE tastes; DROP TABLE withdrawals; DROP TABLE ingredients; DROP TABLE bottles; PRAGMA user_version = 1"
      );
    server.stop().close();
    server = await start();

    expect(await remainingWith(cookie)).toEqual([30]);
    expect(await confirm(cookie)).toBe(200);
    expect(await remainingWith(cookie)).toEqual([20.67]);
  });
});
