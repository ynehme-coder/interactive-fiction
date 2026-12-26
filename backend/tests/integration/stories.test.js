import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("GET /api/stories", () => {
  let server;
  let baseUrl;
  let prisma;

  before(async () => {
    useTestDatabase("stories");

    // Dynamic imports: they must run AFTER DATABASE_URL points at the test database
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));

    await prisma.story.createMany({
      data: [
        { title: "Alpha tale", published: true },
        { title: "Beta tale", published: false },
      ],
    });

    server = app.listen(0); // port 0 = the OS picks a free port
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  it("answers 200 with a paginated JSON body", async () => {
    const res = await fetch(`${baseUrl}/api/stories`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /application\/json/);

    const body = await res.json();
    assert.equal(body.data.length, 2);
    assert.equal(body.total, 2);
    assert.equal(body.page, 1);
  });

  it("caps perPage at 50", async () => {
    const res = await fetch(`${baseUrl}/api/stories?perPage=1000`);
    const body = await res.json();
    assert.equal(body.perPage, 50);
  });

  it("filters by published", async () => {
    const res = await fetch(`${baseUrl}/api/stories?published=true`);
    const body = await res.json();
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].title, "Alpha tale");
  });

  it("refuses an invalid published value with 400", async () => {
    const res = await fetch(`${baseUrl}/api/stories?published=maybe`);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
  });

  it("answers 404 JSON for an unknown route", async () => {
    const res = await fetch(`${baseUrl}/api/nope`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.ok(body.error);
  });
});