import { createClient } from "@supabase/supabase-js";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createLimitedFetch } from "../../lib/supabase/fetch";

// Answers only from the given request on. Earlier ones get no answer at all.
let answerFrom = 1;
let requests = 0;
let server: Server;
let url = "";
const limited = createLimitedFetch({ readMs: 150, writeMs: 150 });

beforeAll(async () => {
  server = createServer((_, response) => {
    requests++;
    if (requests >= answerFrom) response.end("ok");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  requests = 0;
  answerFrom = 1;
});

const failed = (promise: Promise<unknown>) => promise.then(() => false, () => true);

describe("fetch with a time limit", () => {
  it("passes an answer on", async () => {
    expect(await (await limited(url)).text()).toBe("ok");
    expect(requests).toBe(1);
  });

  it("tries a read once more", async () => {
    answerFrom = 2;
    expect(await (await limited(url)).text()).toBe("ok");
    expect(requests).toBe(2);
  });

  it("gives up after the second read", async () => {
    answerFrom = 9;
    expect(await failed(limited(url))).toBe(true);
    expect(requests).toBe(2);
  });

  it("is not retried again by the database library", async () => {
    answerFrom = 99;
    const client = createClient(url, "test-key", { global: { fetch: limited } });
    expect((await client.from("specialties").select("id")).error).not.toBeNull();
    expect(requests).toBe(2);
  });

  it("never sends a write twice", async () => {
    answerFrom = 2;
    expect(await failed(limited(url, { method: "POST", body: "x" }))).toBe(true);
    expect(requests).toBe(1);
  });

  it("stops at once when the caller cancels", async () => {
    answerFrom = 9;
    expect(await failed(limited(url, { signal: AbortSignal.timeout(50) }))).toBe(true);
    expect(requests).toBe(1);
  });
});
