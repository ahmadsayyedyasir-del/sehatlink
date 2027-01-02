// docs/openapi.json against the route files, so the description cannot fall behind unnoticed.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { errorStatus } from "../../lib/api/errors";

const root = fileURLToPath(new URL("../..", import.meta.url));
const apiDir = join(root, "app", "api", "v1");
const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

type Failure = { content: { "application/json": { schema: { properties: { error: { properties: { code: { enum: string[] } } } } } } } };
type Operation = { responses: Record<string, Failure> };
const document = JSON.parse(readFileSync(join(root, "docs", "openapi.json"), "utf8")) as {
  openapi: string;
  paths: Record<string, Record<string, Operation>>;
};

const routeFiles = readdirSync(apiDir, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith("route.ts"))
  .map((file) => join(apiDir, file));

/** "app/api/v1/doctors/[id]/route.ts" is "/doctors/{id}". */
const pathOf = (file: string) =>
  "/" + relative(apiDir, file).split(sep).slice(0, -1).join("/").replace(/\[(\w+)\]/g, "{$1}");

// The route files import server code, so their exports are read from the text.
const exported = routeFiles.flatMap((file) =>
  [...readFileSync(file, "utf8").matchAll(/^export\s+(?:async\s+)?(?:function|const)\s+([A-Z]+)\b/gm)]
    .map((match) => match[1].toLowerCase())
    .filter((name) => METHODS.includes(name))
    .map((method) => `${method} ${pathOf(file)}`),
);

const described = Object.entries(document.paths).flatMap(([path, operations]) =>
  Object.keys(operations).map((method) => `${method} ${path}`),
);

const usedCodes = Object.entries(document.paths).flatMap(([path, operations]) =>
  Object.entries(operations).flatMap(([method, operation]) =>
    Object.entries(operation.responses)
      .filter(([status]) => Number(status) >= 400)
      .flatMap(([status, response]) =>
        response.content["application/json"].schema.properties.error.properties.code.enum.map((code) => ({
          operation: `${method} ${path}`,
          status: Number(status),
          code,
        })),
      ),
  ),
);

// The one code that is not in lib/api/errors.ts: the health check builds its own answer.
const HEALTH = { operation: "get /health", status: 500, code: "DATABASE_UNAVAILABLE" };

describe("docs/openapi.json", () => {
  it("is OpenAPI 3.0", () => {
    expect(document.openapi).toMatch(/^3\.0\./);
  });

  it("describes every exported route method, and nothing else", () => {
    expect(exported.length).toBeGreaterThan(0);
    expect([...described].sort()).toEqual([...exported].sort());
  });

  it("uses only error codes of lib/api/errors.ts, each with its status", () => {
    const shared = usedCodes.filter((used) => used.code !== HEALTH.code);
    expect(shared.length).toBeGreaterThan(0);
    for (const { operation, status, code } of shared) {
      expect(errorStatus, `${operation}: ${code}`).toHaveProperty(code, status);
    }
  });

  it("allows DATABASE_UNAVAILABLE for the health check only, while its route still sends it", () => {
    expect(usedCodes.filter((used) => used.code === HEALTH.code)).toEqual([HEALTH]);
    expect(readFileSync(join(apiDir, "health", "route.ts"), "utf8")).toContain(HEALTH.code);
  });
});
