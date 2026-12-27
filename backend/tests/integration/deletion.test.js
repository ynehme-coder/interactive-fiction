import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("Deleting records (cascade decisions)", () => {
  let server, baseUrl, prisma;

  async function request(method, path, body) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, text, body: text ? JSON.parse(text) : null };
  }

  // A fresh story each time: s1 (start) -> s2 -> s3 -> s1
  async function buildStory() {
    const story = await prisma.story.create({ data: { title: "T", published: true } });
    const make = (title) => prisma.scene.create({ data: { storyId: story.id, title, body: "x" } });
    const [s1, s2, s3] = [await make("S1"), await make("S2"), await make("S3")];
    const link = (a, b) =>
      prisma.choice.create({ data: { text: "go", fromSceneId: a.id, toSceneId: b.id } });
    const c12 = await link(s1, s2);
    const c23 = await link(s2, s3);
    const c31 = await link(s3, s1);
    await prisma.story.update({ where: { id: story.id }, data: { startSceneId: s1.id } });
    return { story, s1, s2, s3, c12, c23, c31 };
  }

  const choiceExists = async (c) => (await prisma.choice.findUnique({ where: { id: c.id } })) !== null;

  before(async () => {
    useTestDatabase("deletion");
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  it("deleting a scene also deletes the choices leaving it and entering it", async () => {
    const { s2, c12, c23, c31 } = await buildStory();
    const res = await request("DELETE", `/api/scenes/${s2.id}`);
    assert.equal(res.status, 204);
    assert.equal(res.text, ""); // 204 has no body
    assert.equal(await choiceExists(c12), false); // entered s2
    assert.equal(await choiceExists(c23), false); // left s2
    assert.equal(await choiceExists(c31), true); // unrelated to s2
  });

  it("deleting a scene deletes playthroughs standing on it and keeps the others", async () => {
    const { story, s2, s3 } = await buildStory();
    const onS2 = await prisma.playthrough.create({ data: { storyId: story.id, currentSceneId: s2.id } });
    const onS3 = await prisma.playthrough.create({ data: { storyId: story.id, currentSceneId: s3.id } });
    assert.equal((await request("DELETE", `/api/scenes/${s2.id}`)).status, 204);
    assert.equal(await prisma.playthrough.findUnique({ where: { id: onS2.id } }), null);
    assert.notEqual(await prisma.playthrough.findUnique({ where: { id: onS3.id } }), null);
  });

  it("deleting the start scene keeps the story but leaves it without a start scene", async () => {
    const { story, s1 } = await buildStory();
    assert.equal((await request("DELETE", `/api/scenes/${s1.id}`)).status, 204);

    const stored = await prisma.story.findUnique({ where: { id: story.id } });
    assert.notEqual(stored, null);
    assert.equal(stored.startSceneId, null);

    // Consequences, handled deliberately and not with a 500:
    const publish = await request("POST", `/api/stories/${story.id}/publish`);
    assert.equal(publish.status, 409);
    assert.equal(publish.body.details.noStartScene, true);

    const play = await request("POST", "/api/plays", { storyId: story.id });
    assert.equal(play.status, 409);
  });

  it("deleting a story deletes its scenes, choices and playthroughs", async () => {
    const { story, s1, c12 } = await buildStory();
    const play = await prisma.playthrough.create({ data: { storyId: story.id, currentSceneId: s1.id } });
    assert.equal((await request("DELETE", `/api/stories/${story.id}`)).status, 204);
    assert.equal(await prisma.scene.count({ where: { storyId: story.id } }), 0);
    assert.equal(await choiceExists(c12), false);
    assert.equal(await prisma.playthrough.findUnique({ where: { id: play.id } }), null);
  });

  it("deleting a choice answers 204, then 404 the second time", async () => {
    const { c12 } = await buildStory();
    assert.equal((await request("DELETE", `/api/choices/${c12.id}`)).status, 204);
    assert.equal((await request("DELETE", `/api/choices/${c12.id}`)).status, 404);
  });

  it("deleting something that does not exist is a 404 (Prisma P2025 mapped centrally)", async () => {
    for (const path of ["/api/scenes/999999", "/api/choices/999999", "/api/stories/999999"]) {
      const res = await request("DELETE", path);
      assert.equal(res.status, 404, path);
      assert.ok(res.body.error);
    }
  });
});