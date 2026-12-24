import type { Bottle } from "@/models/Bottle";
import type { KeptMix } from "@/models/Mix";
import type { FlavorRating } from "@/models/Rating";
import type { Vial } from "@/models/Vial";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PASSWORD = "correct horse";

const start = async () => {
  vi.resetModules();
  return {
    session: await import("@/app/api/session/route"),
    vials: await import("@/app/api/vials/route"),
    vial: await import("@/app/api/vials/[id]/route"),
    purchase: await import("@/app/api/vials/[id]/purchase/route"),
    bottles: await import("@/app/api/bottles/route"),
    bottle: await import("@/app/api/bottles/[id]/route"),
    bottleRating: await import("@/app/api/bottles/[id]/rating/route"),
    flavorRating: await import("@/app/api/flavors/rating/route"),
    keptMixes: await import("@/app/api/mixes/kept/route"),
    keptMix: await import("@/app/api/mixes/kept/[id]/route"),
    database: (await import("./database")).getDatabase,
  };
};

let server: Awaited<ReturnType<typeof start>>;
let folder: string;
let cookie: string;

const request = (method: string, body?: unknown, sent = cookie) =>
  new NextRequest("http://localhost/api", {
    method,
    headers: { cookie: sent },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const withId = (id: number) => ({
  params: Promise.resolve({ id: String(id) }),
});

const connect = async () => {
  const response = await server.session.POST(
    request("POST", { password: PASSWORD }, "")
  );
  return response.headers.get("set-cookie")!.split(";")[0];
};

const read = async (sent = cookie) =>
  (await (
    await server.vials.GET(request("GET", undefined, sent))
  ).json()) as {
    vials: Vial[];
    bottles: Bottle[];
    ratings: FlavorRating[];
    keptMixes: KeptMix[];
  };

const vial = (name: string) => ({
  name,
  brand: "",
  size: 30,
  remaining: 30,
  dosage: 10,
  vg_percentage: 50,
});

const addVial = (name: string) =>
  server.vials.POST(request("POST", vial(name)));

let bottleCount = 0;
/** Returns its id. */
const makeBottle = async (...names: string[]) => {
  const key = `4b1c7a52-0d5e-4f0c-9a34-${String(++bottleCount).padStart(12, "0")}`;
  const response = await server.bottles.POST(
    request("POST", {
      key,
      proposed_volume: 50,
      volume: 50,
      nicotine: 0,
      ingredients: names.map((name) => ({
        kind: "flavor",
        name,
        brand: "",
        volume: 3,
        is_from_stock: true,
      })),
    })
  );
  expect(response.status).toBe(200);
  return (await read()).bottles.find((bottle) => bottle.key === key)!.id;
};

const rateBottle = async (id: number, rating: unknown, sent = cookie) =>
  (
    await server.bottleRating.PUT(request("PUT", { rating }, sent), withId(id))
  ).status;

const rateFlavor = async (name: string, rating: unknown, sent = cookie) =>
  (
    await server.flavorRating.PUT(
      request("PUT", { flavor: { name, brand: "" }, rating }, sent)
    )
  ).status;

const mix = (...names: string[]) => ({
  flavors: names.map((name) => ({ name, brand: "", share: 50 })),
  reason: `${names.join(" et ")} vont ensemble.`,
});

const keep = async (...mixes: unknown[]) =>
  (await server.keptMixes.POST(request("POST", { mixes }))).status;

const keptNames = async (sent = cookie) =>
  (await read(sent)).keptMixes.map(({ flavors }) =>
    flavors.map(({ name }) => name).join("+")
  );

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "juice-"));
  vi.stubEnv("DATABASE_PATH", join(folder, "juice.db"));
  vi.stubEnv("APP_PASSWORD", PASSWORD);
  server = await start();
  cookie = await connect();
});

afterEach(() => {
  server.database().close();
  rmSync(folder, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

const FAILED = { verdict: "failed", comment: "trop sucré" };
const LIKED = { verdict: "liked", comment: "" };

it("needs the password", async () => {
  await keep(mix("A", "B"));
  const id = await makeBottle("A");
  const [{ id: mixId }] = (await read()).keptMixes;
  expect(await rateBottle(id, LIKED, "")).toBe(401);
  expect(await rateFlavor("A", LIKED, "")).toBe(401);
  const refused = [
    await server.keptMixes.POST(request("POST", { mixes: [mix("C", "D")] }, "")),
    await server.keptMix.DELETE(
      request("DELETE", undefined, ""),
      withId(mixId)
    ),
  ];
  expect(refused.map(({ status }) => status)).toEqual([401, 401]);
  expect(await keptNames()).toEqual(["A+B"]);
  const { bottles, ratings } = await read();
  expect(bottles[0].rating).toBeNull();
  expect(ratings).toEqual([]);
});

describe("ratings of bottles", () => {
  it("replaces a rating, for every session", async () => {
    const id = await makeBottle("A");
    const other = await connect();
    await rateBottle(id, FAILED);
    expect((await read(other)).bottles[0].rating).toEqual(FAILED);
    await rateBottle(id, LIKED);
    expect((await read(other)).bottles[0].rating).toEqual(LIKED);
    expect((await read()).bottles).toHaveLength(1);
  });

  it("takes a rating back", async () => {
    const id = await makeBottle("A");
    await rateBottle(id, FAILED);
    expect(await rateBottle(id, null)).toBe(200);
    expect((await read()).bottles[0].rating).toBeNull();
  });

  it("goes away with its bottle", async () => {
    const id = await makeBottle("A");
    await rateBottle(id, FAILED);
    await server.bottle.DELETE(request("DELETE"), withId(id));
    expect((await read()).bottles).toEqual([]);
    expect(await rateBottle(id, LIKED)).toBe(404);
  });

  it("leaves the stock and the flavors alone", async () => {
    await addVial("A");
    const id = await makeBottle("A");
    await rateBottle(id, FAILED);
    const { vials, ratings } = await read();
    expect(vials[0].remaining).toBe(27);
    expect(ratings).toEqual([]);
  });

  it("refuses values that make no sense", async () => {
    const id = await makeBottle("A");
    for (const wrong of [
      undefined,
      "liked",
      { verdict: "meh" },
      { verdict: "liked", comment: "a".repeat(301) },
    ]) {
      expect(await rateBottle(id, wrong)).toBe(400);
      expect(await rateFlavor("A", wrong)).toBe(400);
    }
    expect((await read()).bottles[0].rating).toBeNull();
  });
});

describe("ratings of flavors", () => {
  it("holds for all the vials of the flavor, even bought later", async () => {
    await addVial("A");
    await addVial("a");
    await rateFlavor("A", FAILED);
    const [{ id }] = (await read()).vials;
    await server.purchase.POST(request("POST"), withId(id));
    const { vials, ratings } = await read();
    expect(vials).toHaveLength(3);
    expect(ratings).toEqual([{ name: "A", brand: "", ...FAILED }]);

    await rateFlavor("a", LIKED);
    expect((await read()).ratings).toMatchObject([{ verdict: "liked" }]);
    await rateFlavor("A", null);
    expect((await read()).ratings).toEqual([]);
  });

  it("follows a flavor that is renamed", async () => {
    await addVial("A");
    await rateFlavor("A", FAILED);
    const [{ id }] = (await read()).vials;
    await server.vial.PUT(request("PUT", vial("Ananas")), withId(id));
    expect((await read()).ratings).toContainEqual({
      name: "Ananas",
      brand: "",
      ...FAILED,
    });
  });
});

describe("mixes to try", () => {
  it("keeps each mix once, across a restart and sessions", async () => {
    expect(await keep(mix("A", "B"))).toBe(200);
    expect(await keep(mix("B", "A"), mix("A", "C"), mix("A", "D"))).toBe(200);
    expect(await keptNames()).toEqual(["A+B", "A+C", "A+D"]);

    server.database().close();
    server = await start();
    expect(await keptNames(await connect())).toEqual(["A+B", "A+C", "A+D"]);
    const [first] = (await read()).keptMixes;
    expect(first).toEqual({ id: expect.any(Number), ...mix("A", "B") });
  });

  it("takes off the one that was made, and the one that is removed", async () => {
    await keep(mix("A", "B"), mix("A", "C"), mix("A", "D"));
    await makeBottle("B", "A");
    expect(await keptNames()).toEqual(["A+C", "A+D"]);

    const [{ id }] = (await read()).keptMixes;
    const remove = async () =>
      (await server.keptMix.DELETE(request("DELETE"), withId(id))).status;
    expect(await remove()).toBe(200);
    expect(await keptNames()).toEqual(["A+D"]);
    expect(await remove()).toBe(404);
  });

  it("leaves a mix whose flavors are only partly in the bottle", async () => {
    await keep(mix("A", "B"));
    await makeBottle("A");
    await makeBottle("A", "B", "C");
    expect(await keptNames()).toEqual(["A+B"]);
  });

  it("gives the mix back when its bottle is cancelled", async () => {
    await keep(mix("A", "B"));
    const id = await makeBottle("A", "B");
    expect(await keptNames()).toEqual([]);
    await server.bottle.DELETE(request("DELETE"), withId(id));
    expect(await keptNames()).toEqual(["A+B"]);
  });

  it("does not give it back while another bottle of it is there", async () => {
    await keep(mix("A", "B"));
    const first = await makeBottle("A", "B");
    const second = await makeBottle("B", "A");
    const cancel = (id: number) =>
      server.bottle.DELETE(request("DELETE"), withId(id));
    await cancel(first);
    expect(await keptNames()).toEqual([]);
    await cancel(second);
    expect(await keptNames()).toEqual(["A+B"]);
  });

  it("can keep again a mix that was made", async () => {
    await keep(mix("A", "B"));
    await makeBottle("A", "B");
    await keep(mix("A", "B"));
    expect(await keptNames()).toEqual(["A+B"]);
  });

  it("refuses values that make no sense", async () => {
    expect(await keep()).toBe(400);
    expect(await keep(mix("A"))).toBe(400);
    expect(await keep({ ...mix("A", "B"), reason: "" })).toBe(400);
    expect(await keptNames()).toEqual([]);
  });
});
