import type { FlavorTastes, MixSearch } from "@/models/Mix";
import type { Vial } from "@/models/Vial";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PASSWORD = "correct horse";
const TOKEN = "keyof-secret-token";
const API = "http://keyof.test";

const start = async () => {
  vi.resetModules();
  return {
    session: await import("@/app/api/session/route"),
    vials: await import("@/app/api/vials/route"),
    vial: await import("@/app/api/vials/[id]/route"),
    mixes: await import("@/app/api/mixes/route"),
    bottles: await import("@/app/api/bottles/route"),
    bottleRating: await import("@/app/api/bottles/[id]/rating/route"),
    flavorRating: await import("@/app/api/flavors/rating/route"),
    database: (await import("./database")).getDatabase,
  };
};

let server: Awaited<ReturnType<typeof start>>;
let folder: string;
let cookie: string;

/** Stands for the Keyof API. */
const keyof = {
  /** What was asked to the agent, one per run. */
  inputs: [] as string[],
  /** Gives the output of a run. */
  answer: (() => "") as (input: string) => string,
  status: "completed",
  /** Answers every request with it, when set. */
  httpStatus: undefined as number | undefined,
  isDown: false,
  cancelled: [] as string[],
};

const handle = async (url: string, { method, body, headers }: RequestInit) => {
  if (keyof.isDown) throw new TypeError("fetch failed");
  expect(new Headers(headers).get("Authorization")).toBe(`Bearer ${TOKEN}`);
  if (keyof.httpStatus) {
    return Response.json({ detail: "refusé" }, { status: keyof.httpStatus });
  }

  const path = url.slice(API.length);
  if (method === "POST" && path === "/runs") {
    const { agent, input } = JSON.parse(String(body));
    expect(agent).toBe("research");
    keyof.inputs.push(input);
    return Response.json({ id: `run_${keyof.inputs.length - 1}` });
  }
  if (method === "POST" && path.endsWith("/cancel")) {
    keyof.cancelled.push(path);
    return Response.json({ ok: true });
  }
  const input = keyof.inputs[Number(path.split("_")[1])];
  return Response.json({
    status: keyof.status,
    output: keyof.status === "completed" ? keyof.answer(input) : null,
  });
};

const request = (method: string, body?: unknown, sent = cookie) =>
  new NextRequest("http://localhost/api", {
    method,
    headers: { cookie: sent },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const vial = (name: string, values: Partial<Vial> = {}) => ({
  name,
  brand: "",
  size: 30,
  remaining: 30,
  dosage: 10,
  vg_percentage: 50,
  ...values,
});

const add = async (...names: string[]) => {
  for (const name of names) {
    await server.vials.POST(request("POST", vial(name)));
  }
};

const readStock = async () =>
  (await (await server.vials.GET(request("GET"))).json()) as {
    vials: Vial[];
    tastes: FlavorTastes[];
  };

const tastes = async () =>
  Object.fromEntries(
    (await readStock()).tastes.map((one) => [one.name, one.tastes])
  );

const ask = async (name: string | null) =>
  server.mixes.POST(
    request("POST", { flavor: name === null ? null : { name, brand: "" } })
  );

const readSearch = async () =>
  (
    (await (await server.mixes.GET(request("GET"))).json()) as {
      search: MixSearch;
    }
  ).search;

/** Lets the time of a search go by, a poll at a time. */
const finish = async () => {
  for (let polls = 0; polls < 400; polls++) {
    const search = await readSearch();
    if (search.status !== "tasting" && search.status !== "mixing") {
      return search;
    }
    await vi.advanceTimersByTimeAsync(3000);
  }
  throw new Error("It never ends");
};

const isAboutTastes = (input: string) => input.includes("Cherche sur le web");

/** The flavors of the prompt, by name. */
const idsOf = (input: string) => {
  const line = input.split("\n").find((one) => one.startsWith("[{"))!;
  return Object.fromEntries(
    (JSON.parse(line) as { id: number; nom: string }[]).map(({ id, nom }) => [
      nom,
      id,
    ])
  );
};

/** Knows every flavor but the ones named here. */
const answerWith =
  (
    getMixes: (ids: Record<string, number>) => [number, number][][],
    ...unknown: string[]
  ) =>
  (input: string) => {
    const ids = idsOf(input);
    return isAboutTastes(input)
      ? JSON.stringify({
          aromes: Object.entries(ids).map(([name, id]) => ({
            id,
            saveurs: unknown.includes(name) ? [] : [`goût ${name}`, "frais"],
          })),
        })
      : JSON.stringify({
          melanges: getMixes(ids).map((parts) => ({
            aromes: parts.map(([id, part]) => ({ id, part })),
            raison: "Ils vont ensemble.",
          })),
        });
  };

const pair = answerWith((ids) => [
  [
    [ids.A, 50],
    [ids.B, 50],
  ],
]);

beforeEach(async () => {
  vi.useFakeTimers({
    now: new Date("2026-12-24T12:00:00Z"),
    toFake: ["Date", "setTimeout"],
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  folder = mkdtempSync(join(tmpdir(), "juice-"));
  vi.stubEnv("DATABASE_PATH", join(folder, "juice.db"));
  vi.stubEnv("APP_PASSWORD", PASSWORD);
  vi.stubEnv("KEYOF_TOKEN", TOKEN);
  vi.stubEnv("KEYOF_API_URL", `${API}/`);
  vi.stubGlobal("fetch", vi.fn(handle));
  Object.assign(keyof, {
    inputs: [],
    answer: pair,
    status: "completed",
    httpStatus: undefined,
    isDown: false,
    cancelled: [],
  });
  server = await start();
  const response = await server.session.POST(
    request("POST", { password: PASSWORD }, "")
  );
  cookie = response.headers.get("set-cookie")!.split(";")[0];
});

afterEach(() => {
  server.database().close();
  rmSync(folder, { recursive: true, force: true });
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("mixes", () => {
  it("refuses without the password, and asks the AI nothing", async () => {
    await add("A", "B");
    const body = { flavor: { name: "A", brand: "" } };
    expect((await server.mixes.POST(request("POST", body, ""))).status).toBe(401);
    expect((await server.mixes.GET(request("GET", undefined, ""))).status).toBe(
      401
    );
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("answers before the AI, then gives the mixes", async () => {
    await add("A", "B");
    const response = await ask("A");
    expect(await response.json()).toEqual({ search: { status: "tasting" } });
    expect(await finish()).toEqual({
      status: "done",
      first: { name: "A", brand: "" },
      mixes: [
        {
          flavors: [
            { name: "A", brand: "", share: 50 },
            { name: "B", brand: "", share: 50 },
          ],
          reason: "Ils vont ensemble.",
        },
      ],
    });
    expect(keyof.inputs[1]).toContain("goût B, frais");
  });

  it("searches the tastes of a flavor once", async () => {
    await add("A", "B");
    await ask("A");
    await finish();
    expect(await tastes()).toEqual({ A: "goût A, frais", B: "goût B, frais" });
    await ask("A");
    await finish();
    expect(keyof.inputs.map(isAboutTastes)).toEqual([true, false, false]);

    await add("C");
    await ask("A");
    await finish();
    expect(Object.keys(idsOf(keyof.inputs[3]))).toEqual(["C"]);
  });

  it("starts one search at a time", async () => {
    await add("A", "B");
    await ask("A");
    await ask("A");
    await finish();
    expect(keyof.inputs).toHaveLength(2);
  });

  it("uses corrected tastes in place of the ones it found", async () => {
    await add("A", "B");
    await ask("A");
    await finish();
    const [{ id, ...first }] = (await readStock()).vials;
    const change = (value?: string) =>
      server.vial.PUT(request("PUT", { ...first, tastes: value }), {
        params: Promise.resolve({ id: String(id) }),
      });

    await change("cactus");
    expect((await tastes()).A).toBe("cactus");
    await change();
    expect((await tastes()).A).toBe("cactus");

    await ask("A");
    await finish();
    expect(keyof.inputs.at(-1)).toContain("cactus");
    expect(keyof.inputs.at(-1)).not.toContain("goût A");

    server.database().close();
    server = await start();
    expect((await tastes()).A).toBe("cactus");

    await change("");
    expect(await tastes()).toEqual({ B: "goût B, frais" });
  });

  it("keeps what was typed while it was searching", async () => {
    await add("A", "B");
    await ask("A");
    await server.vials.POST(request("POST", vial("A", { tastes: "melon" } as object)));
    await finish();
    expect((await tastes()).A).toBe("melon");
  });

  it("leaves out a flavor whose tastes it does not find", async () => {
    await add("A", "B", "C");
    keyof.answer = answerWith(
      (ids) => [
        [
          [ids.A, 50],
          [ids.B, 50],
        ],
      ],
      "C"
    );
    await ask("A");
    expect((await finish()).status).toBe("done");
    expect((await tastes()).C).toBe("");
    expect(Object.keys(idsOf(keyof.inputs[1]))).toEqual(["A", "B"]);

    await ask("C");
    expect(await finish()).toMatchObject({
      status: "failed",
      error: expect.stringMatching(/^Saveurs inconnues pour C\./),
    });
  });

  it("leaves out the mixes that break the rules", async () => {
    await add("A", "B", "C", "D");
    keyof.answer = answerWith(({ A, B, C, D }) => [
      [[A, 50], [B, 50]],
      [[B, 50], [C, 50]],
      [[A, 50], [99, 50]],
      [[A, 70], [C, 30]],
      [[A, 70], [D, 30]],
    ]);
    await ask("A");
    const search = await finish();
    expect(
      search.status === "done" &&
        search.mixes.map(({ flavors }) =>
          flavors.map(({ name }) => name).join("")
        )
    ).toEqual(["AB", "AC", "AD"]);
  });

  it("keeps the good items of an answer that is partly wrong", async () => {
    await add("A", "B", "C");
    keyof.answer = (input) => {
      const { A, B, C } = idsOf(input);
      return isAboutTastes(input)
        ? JSON.stringify({
            aromes: [
              { id: A, saveurs: ["ananas"] },
              { id: String(B), saveurs: ["banane"] },
              { id: C, saveurs: null },
            ],
          })
        : JSON.stringify({
            melanges: [
              { aromes: [{ id: A, part: 100 }] },
              {
                aromes: [
                  { id: A, part: "40 %" },
                  { id: B, part: "60" },
                ],
                raison: "Accord.",
              },
            ],
          });
    };
    await ask("A");
    const search = await finish();
    expect(search.status === "done" && search.mixes).toHaveLength(1);
    // C had an answer, only unreadable: it will be searched again.
    expect(await tastes()).toEqual({ A: "ananas", B: "banane" });
  });

  it("does not search forever a flavor that the AI leaves out", async () => {
    await add("A", "B", "C");
    keyof.answer = (input) => {
      if (!isAboutTastes(input)) return pair(input);
      const { aromes } = JSON.parse(pair(input));
      return JSON.stringify({ aromes: aromes.slice(0, 2) });
    };
    await ask("A");
    await finish();
    expect((await tastes()).C).toBe("");
  });

  it("goes on with the known flavors when a search fails", async () => {
    await add("A", "B");
    await ask("A");
    await finish();
    await add("C");
    keyof.answer = (input) => (isAboutTastes(input) ? "Désolé." : pair(input));
    await ask("A");
    expect((await finish()).status).toBe("done");
    expect(Object.keys(await tastes())).toEqual(["A", "B"]);
  });

  it("keeps the tastes of a flavor that is renamed", async () => {
    await server.vials.POST(
      request("POST", { ...vial("Remon"), tastes: "cactus" })
    );
    const [{ id, ...remon }] = (await readStock()).vials;
    await server.vial.PUT(request("PUT", { ...remon, brand: "Fighter Fuel" }), {
      params: Promise.resolve({ id: String(id) }),
    });
    expect((await readStock()).tastes).toContainEqual({
      name: "Remon",
      brand: "Fighter Fuel",
      tastes: "cactus",
    });
  });

  it("draws the first flavor among the ones that are left", async () => {
    await server.vials.POST(request("POST", vial("A", { remaining: 0 })));
    await add("B");
    await ask(null);
    expect(await finish()).toMatchObject({
      status: "done",
      first: { name: "B" },
    });
  });

  const rateFlavor = (name: string, rating: unknown) =>
    server.flavorRating.PUT(
      request("PUT", { flavor: { name, brand: "" }, rating })
    );

  const makeRatedBottle = async (rating: unknown, ...names: string[]) => {
    const response = await server.bottles.POST(
      request("POST", {
        key: "4b1c7a52-0d5e-4f0c-9a34-5f1d2c3b4a59",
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
    const { bottles } = (await response.json()) as { bottles: { id: number }[] };
    await server.bottleRating.PUT(request("PUT", { rating }), {
      params: Promise.resolve({ id: String(bottles[0].id) }),
    });
  };

  const namesOf = (search: MixSearch) =>
    search.status === "done"
      ? search.mixes.map(({ flavors }) =>
          flavors.map(({ name }) => name).join("")
        )
      : search;

  it("never proposes the flavors of a failed bottle again", async () => {
    await add("A", "B", "C");
    await makeRatedBottle({ verdict: "failed" }, "B", "A");
    keyof.answer = answerWith(({ A, B, C }) => [
      [[A, 80], [B, 20]],
      [[A, 40], [B, 30], [C, 30]],
    ]);
    await ask("A");
    expect(namesOf(await finish())).toEqual(["ABC"]);
  });

  it("recognizes a failed mix whose flavor was renamed", async () => {
    await add("Fraise", "B", "C");
    await makeRatedBottle({ verdict: "failed" }, "Fraise", "B");
    const [{ id, ...fraise }] = (await readStock()).vials;
    await server.vial.PUT(
      request("PUT", { ...fraise, name: "A", brand: "Kung Fruits" }),
      { params: Promise.resolve({ id: String(id) }) }
    );
    keyof.answer = answerWith(({ A, B, C }) => [
      [[A, 50], [B, 50]],
      [[A, 50], [C, 50]],
    ]);
    await server.mixes.POST(
      request("POST", { flavor: { name: "A", brand: "Kung Fruits" } })
    );
    expect(namesOf(await finish())).toEqual(["AC"]);
  });

  it("never proposes a failed flavor, even rated during the search", async () => {
    await add("A", "B", "C", "D");
    await rateFlavor("C", { verdict: "failed" });
    keyof.answer = answerWith(({ A, B, D }) => [
      [[A, 50], [D, 50]],
      [[A, 50], [B, 50]],
    ]);
    await ask("A");
    // The tastes come first: this one is already on its way to the AI.
    await vi.advanceTimersByTimeAsync(3000);
    expect((await readSearch()).status).toBe("mixing");
    await rateFlavor("D", { verdict: "failed" });
    expect(namesOf(await finish())).toEqual(["AB"]);
    for (const input of keyof.inputs) {
      expect(Object.keys(idsOf(input))).not.toContain("C");
    }

    await ask("C");
    expect(await finish()).toEqual({
      status: "failed",
      error: expect.stringMatching(/^C est noté raté/),
    });
  });

  it("tells the AI what was liked and what was not", async () => {
    await add("A", "B");
    await ask("A");
    await finish();
    expect(keyof.inputs.at(-1)).not.toMatch(/avis/);

    await makeRatedBottle({ verdict: "failed", comment: "trop sucré" }, "A");
    await rateFlavor("B", { verdict: "liked", comment: "bien frais" });
    await ask("A");
    await finish();
    const line = keyof.inputs
      .at(-1)!
      .split("\n")
      .find((one) => one.startsWith('{"aromes"'))!;
    expect(JSON.parse(line)).toEqual({
      aromes: [
        { nom: "B", marque: "", avis: "aimé", commentaire: "bien frais" },
      ],
      bouteilles: [
        {
          aromes: [{ nom: "A", marque: "", dosage: "6 %" }],
          avis: "raté",
          commentaire: "trop sucré",
        },
      ],
    });
  });

  it("reads an answer wrapped in a code block and notes", async () => {
    await add("A", "B");
    keyof.answer = (input) =>
      `Voici, d'après {3} :\n\`\`\`json\n${pair(input)}\n\`\`\`\nSources {1} et {2}.`;
    await ask("A");
    expect((await finish()).status).toBe("done");
  });

  it.each([
    ["is down", { isDown: true }, /ne répond pas/],
    ["breaks", { httpStatus: 500 }, /ne répond pas/],
    ["refuses the token", { httpStatus: 403 }, /refuse le jeton/],
    ["fails", { status: "failed" }, /ne répond pas/],
    ["waits for an approval", { status: "input-required" }, /ne répond pas/],
    ["never ends", { status: "working" }, /ne répond pas/],
    ["talks", { answer: () => "Désolé, {rien}." }, /inutilisable/],
  ])("reports that the AI %s, then works again", async (_, state, error) => {
    await add("A", "B");
    const before = { ...keyof };
    Object.assign(keyof, state);
    await ask("A");
    expect(await finish()).toEqual({
      status: "failed",
      error: expect.stringMatching(error),
    });

    Object.assign(keyof, before);
    await ask("A");
    expect((await finish()).status).toBe("done");
  });

  it("stops the run it no longer waits for", async () => {
    await add("A", "B");
    keyof.status = "working";
    await ask("A");
    await finish();
    expect(keyof.cancelled).toEqual(["/runs/run_0/cancel"]);
  });

  it("goes on when the API misses a few polls", async () => {
    await add("A", "B");
    keyof.status = "working";
    await ask("A");
    await vi.advanceTimersByTimeAsync(3000);
    keyof.isDown = true;
    await vi.advanceTimersByTimeAsync(9000);
    keyof.isDown = false;
    keyof.status = "completed";
    expect((await finish()).status).toBe("done");
  });

  it("says so when it has no token", async () => {
    vi.stubEnv("KEYOF_TOKEN", "");
    await add("A", "B");
    await ask("A");
    expect(await finish()).toMatchObject({
      status: "failed",
      error: expect.stringMatching(/pas configurée/),
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("never sends the token to the browser", async () => {
    await add("A", "B");
    const answers = [await (await ask("A")).text()];
    await finish();
    keyof.httpStatus = 401;
    await ask("A");
    await finish();
    answers.push(await (await server.mixes.GET(request("GET"))).text());
    answers.push(await (await server.vials.GET(request("GET"))).text());
    expect(answers.join()).not.toContain(TOKEN);
  });

  it("refuses values that make no sense", async () => {
    for (const wrong of [{}, { flavor: "A" }, { flavor: { name: "" } }]) {
      expect((await server.mixes.POST(request("POST", wrong))).status).toBe(400);
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});
