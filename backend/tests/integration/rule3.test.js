import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("Rule 3: a story cannot be published broken", () => {
  let server, baseUrl, prisma;
  let stories = {};
  let scenes = {};

  async function request(method, path) {
    const res = await fetch(`${baseUrl}${path}`, { method });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  async function isPublished(storyId) {
    return (await prisma.story.findUnique({ where: { id: storyId } })).published;
  }

  before(async () => {
    useTestDatabase("rule3");
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));

    const make = (storyId, title, extra = {}) =>
      prisma.scene.create({ data: { storyId, title, body: "text", ...extra } });
    const link = (from, to) =>
      prisma.choice.create({ data: { text: "go", fromSceneId: from.id, toSceneId: to.id } });

    // A valid story: V1 -> V2 (ending)
    stories.valid = await prisma.story.create({ data: { title: "Valid" } });
    const v1 = await make(stories.valid.id, "V1");
    const v2 = await make(stories.valid.id, "V2", { isEnding: true });
    await link(v1, v2);
    await prisma.story.update({ where: { id: stories.valid.id }, data: { startSceneId: v1.id } });

    // A broken story: one dead end ("Dead end") and one unreachable scene ("Orphan")
    stories.broken = await prisma.story.create({ data: { title: "Broken" } });
    scenes.start = await make(stories.broken.id, "Start");
    scenes.ok = await make(stories.broken.id, "Ok", { isEnding: true });
    scenes.dead = await make(stories.broken.id, "Dead end");
    scenes.orphan = await make(stories.broken.id, "Orphan");
    await link(scenes.start, scenes.ok);
    await link(scenes.start, scenes.dead);
    await link(scenes.orphan, scenes.start);
    await prisma.story.update({
      where: { id: stories.broken.id },
      data: { startSceneId: scenes.start.id },
    });

    // A story with scenes but no start scene
    stories.noStart = await prisma.story.create({ data: { title: "No start" } });
    await make(stories.noStart.id, "Lonely", { isEnding: true });

    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  it("refuses a broken story with 409 and names the offending scenes", async () => {
    const res = await request("POST", `/api/stories/${stories.broken.id}/publish`);
    assert.equal(res.status, 409);
    assert.equal(res.body.error, "this story cannot be published");
    assert.deepEqual(res.body.details, {
      noStartScene: false,
      unreachable: [{ id: scenes.orphan.id, title: "Orphan" }],
      deadEnds: [{ id: scenes.dead.id, title: "Dead end" }],
    });
    assert.equal(await isPublished(stories.broken.id), false);
  });

  it("refuses a story with no start scene", async () => {
    const res = await request("POST", `/api/stories/${stories.noStart.id}/publish`);
    assert.equal(res.status, 409);
    assert.equal(res.body.details.noStartScene, true);
    assert.deepEqual(res.body.details.unreachable, []);
    assert.equal(await isPublished(stories.noStart.id), false);
  });

  it("publishes a valid story", async () => {
    const res = await request("POST", `/api/stories/${stories.valid.id}/publish`);
    assert.equal(res.status, 200);
    assert.equal(res.body.published, true);
    assert.equal(await isPublished(stories.valid.id), true);
  });

  it("publishes the broken story once it is fixed", async () => {
    await prisma.scene.update({ where: { id: scenes.dead.id }, data: { isEnding: true } });
    await prisma.choice.create({
      data: { text: "climb", fromSceneId: scenes.start.id, toSceneId: scenes.orphan.id },
    });
    const res = await request("POST", `/api/stories/${stories.broken.id}/publish`);
    assert.equal(res.status, 200);
    assert.equal(await isPublished(stories.broken.id), true);
  });

  it("answers 404 for an unknown story", async () => {
    const res = await request("POST", "/api/stories/999999/publish");
    assert.equal(res.status, 404);
  });

  it("answers 400 for an invalid id", async () => {
    const res = await request("POST", "/api/stories/abc/publish");
    assert.equal(res.status, 400);
  });
});