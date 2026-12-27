import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("Rule 2: a move must be legal", () => {
  let server, baseUrl, prisma;
  let scenes = {}; // a1, a2, a3 in story A; b1, b2 in story B
  let choices = {}; // c12 (a1 -> a2), c23 (a2 -> a3), cB (b1 -> b2)

  async function request(method, path, body) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  // Each test starts from its own fresh playthrough, standing on a1
  async function freshPlay() {
    const res = await request("POST", "/api/plays", { storyId: scenes.a1.storyId });
    assert.equal(res.status, 201);
    return res.body.id;
  }

  async function currentSceneId(playId) {
    return (await request("GET", `/api/plays/${playId}`)).body.currentScene.id;
  }

  before(async () => {
    useTestDatabase("rule2");
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));

    const makeScene = (storyId, title) =>
      prisma.scene.create({ data: { storyId, title, body: "text" } });
    const makeChoice = (text, from, to) =>
      prisma.choice.create({ data: { text, fromSceneId: from.id, toSceneId: to.id } });

    // Story A: a1 -> a2 -> a3
    const storyA = await prisma.story.create({ data: { title: "Story A", published: true } });
    scenes.a1 = await makeScene(storyA.id, "A1");
    scenes.a2 = await makeScene(storyA.id, "A2");
    scenes.a3 = await makeScene(storyA.id, "A3");
    choices.c12 = await makeChoice("to A2", scenes.a1, scenes.a2);
    choices.c23 = await makeChoice("to A3", scenes.a2, scenes.a3);
    await prisma.story.update({ where: { id: storyA.id }, data: { startSceneId: scenes.a1.id } });

    // Story B: b1 -> b2 (a different story)
    const storyB = await prisma.story.create({ data: { title: "Story B", published: true } });
    scenes.b1 = await makeScene(storyB.id, "B1");
    scenes.b2 = await makeScene(storyB.id, "B2");
    choices.cB = await makeChoice("to B2", scenes.b1, scenes.b2);
    await prisma.story.update({ where: { id: storyB.id }, data: { startSceneId: scenes.b1.id } });

    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  it("starts the playthrough on the start scene, chosen by the server", async () => {
    const playId = await freshPlay();
    assert.equal(await currentSceneId(playId), scenes.a1.id);
  });

  it("advances on a legal move", async () => {
    const playId = await freshPlay();
    const res = await request("POST", `/api/plays/${playId}/choices`, { choiceId: choices.c12.id });
    assert.equal(res.status, 200);
    assert.equal(res.body.currentScene.id, scenes.a2.id);
    assert.equal(await currentSceneId(playId), scenes.a2.id);
  });

  it("refuses a choice from another scene with 409 and does not move", async () => {
    const playId = await freshPlay(); // standing on a1; c23 leaves a2
    const res = await request("POST", `/api/plays/${playId}/choices`, { choiceId: choices.c23.id });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /current scene/);
    assert.equal(await currentSceneId(playId), scenes.a1.id);
  });

  it("refuses a choice from another story with 409 and does not move", async () => {
    const playId = await freshPlay();
    const res = await request("POST", `/api/plays/${playId}/choices`, { choiceId: choices.cB.id });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /different story/);
    assert.equal(await currentSceneId(playId), scenes.a1.id);
  });

  it("ignores a scene id sent by the client", async () => {
    const playId = await freshPlay();
    const res = await request("POST", `/api/plays/${playId}/choices`, {
      choiceId: choices.c12.id,
      currentSceneId: scenes.a3.id, // an attempt to jump ahead
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.currentScene.id, scenes.a2.id);
  });

  it("answers 404 for an unknown choice, and 400 for a bad choice id", async () => {
    const playId = await freshPlay();
    const missing = await request("POST", `/api/plays/${playId}/choices`, { choiceId: 999999 });
    assert.equal(missing.status, 404);
    const bad = await request("POST", `/api/plays/${playId}/choices`, { choiceId: "abc" });
    assert.equal(bad.status, 400);
    assert.equal(await currentSceneId(playId), scenes.a1.id);
  });

  it("answers 404 for an unknown playthrough", async () => {
    const res = await request("POST", "/api/plays/999999/choices", { choiceId: choices.c12.id });
    assert.equal(res.status, 404);
  });
});