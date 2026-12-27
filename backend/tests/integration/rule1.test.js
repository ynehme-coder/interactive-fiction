import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("Rule 1: a choice stays inside its story", () => {
  let server, baseUrl, prisma;
  let a1, a2, a3, b1; // a1..a3 belong to story A, b1 to story B

  async function request(method, path, body) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  const countChoicesFrom = (scene) => prisma.choice.count({ where: { fromSceneId: scene.id } });

  before(async () => {
    useTestDatabase("rule1");
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));

    const storyA = await prisma.story.create({ data: { title: "Story A" } });
    const storyB = await prisma.story.create({ data: { title: "Story B" } });
    const make = (storyId, title) => prisma.scene.create({ data: { storyId, title, body: "text" } });
    a1 = await make(storyA.id, "A1");
    a2 = await make(storyA.id, "A2");
    a3 = await make(storyA.id, "A3");
    b1 = await make(storyB.id, "B1");

    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  it("creates a choice whose target is in the same story", async () => {
    const res = await request("POST", `/api/scenes/${a1.id}/choices`, { text: "to A2", toSceneId: a2.id });
    assert.equal(res.status, 201);
    assert.equal(res.body.fromSceneId, a1.id);
    assert.equal(res.body.toSceneId, a2.id);
  });

  it("refuses a target in another story with 400 and creates nothing", async () => {
    const before = await countChoicesFrom(a1);
    const res = await request("POST", `/api/scenes/${a1.id}/choices`, { text: "cheat", toSceneId: b1.id });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /same story/);
    assert.equal(res.body.details.toSceneId, "belongs to a different story");
    assert.equal(await countChoicesFrom(a1), before);
  });

  it("refuses to re-target an existing choice into another story, and leaves it unchanged", async () => {
    const choice = await prisma.choice.create({
      data: { text: "keep", fromSceneId: a2.id, toSceneId: a3.id },
    });
    const res = await request("PATCH", `/api/choices/${choice.id}`, { toSceneId: b1.id });
    assert.equal(res.status, 400);
    const stored = await prisma.choice.findUnique({ where: { id: choice.id } });
    assert.equal(stored.toSceneId, a3.id);
  });

  it("allows re-targeting within the same story", async () => {
    const choice = await prisma.choice.create({
      data: { text: "move", fromSceneId: a2.id, toSceneId: a3.id },
    });
    const res = await request("PATCH", `/api/choices/${choice.id}`, { toSceneId: a1.id });
    assert.equal(res.status, 200);
    assert.equal(res.body.toSceneId, a1.id);
  });

  it("refuses a target that does not exist with 400", async () => {
    const res = await request("POST", `/api/scenes/${a1.id}/choices`, { text: "x", toSceneId: 999999 });
    assert.equal(res.status, 400);
    assert.equal(res.body.details.toSceneId, "scene does not exist");
  });

  it("refuses missing fields with 400 naming each one", async () => {
    const res = await request("POST", `/api/scenes/${a1.id}/choices`, {});
    assert.equal(res.status, 400);
    assert.ok(res.body.details.text);
    assert.ok(res.body.details.toSceneId);
  });

  it("answers 404 for a scene that does not exist, 400 for an invalid id", async () => {
    const missing = await request("POST", "/api/scenes/999999/choices", { text: "x", toSceneId: a2.id });
    assert.equal(missing.status, 404);
    const invalid = await request("POST", "/api/scenes/abc/choices", { text: "x", toSceneId: a2.id });
    assert.equal(invalid.status, 400);
  });
});