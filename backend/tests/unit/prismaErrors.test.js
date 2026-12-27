import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapPrismaError } from "../../utils/prismaErrors.js";

describe("mapPrismaError", () => {
  it("maps P2002 (unique constraint) to 409", () => {
    assert.equal(mapPrismaError({ code: "P2002" }).status, 409);
  });

  it("maps P2025 (record not found) to 404", () => {
    assert.equal(mapPrismaError({ code: "P2025" }).status, 404);
  });

  it("leaves other errors alone", () => {
    assert.equal(mapPrismaError({ code: "P9999" }), null);
    assert.equal(mapPrismaError(new Error("boom")), null);
    assert.equal(mapPrismaError(undefined), null);
  });
});