import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { useTestDatabase } from "../helpers.js";

describe("Status codes and validation audit", () => {
  let server, baseUrl, prisma;
  const ids = {};

  // Sends a request. `body` is JSON-encoded; `raw` is sent as-is (to test broken JSON).
  async function send(method, path, body, raw) {
    const options = { method };
    if (raw !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = raw;
    } else if (body !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    const res = await fetch(`${baseUrl}${path}`, options);
    const text = await res.text();
    return { status: res.status, text, body: text ? JSON.parse(text) : null };
  }

  const resolve = (value) => (typeof value === "function" ? value() : value);

  before(async () => {
    useTestDatabase("audit");
    const { default: app } = await import("../../app.js");
    ({ prisma } = await import("../../db.js"));

    // A valid published story: a -> b (ending), start = a, one choice
    const story = await prisma.story.create({ data: { title: "Main", published: true } });
    const a = await prisma.scene.create({ data: { storyId: story.id, title: "A", body: "text" } });
    const b = await prisma.scene.create({
      data: { storyId: story.id, title: "B", body: "text", isEnding: true },
    });
    const choice = await prisma.choice.create({
      data: { text: "go", fromSceneId: a.id, toSceneId: b.id },
    });
    await prisma.story.update({ where: { id: story.id }, data: { startSceneId: a.id } });
    const play = await prisma.playthrough.create({
      data: { storyId: story.id, currentSceneId: a.id },
    });

    // A scene from another story (for the start-scene check)
    const other = await prisma.story.create({ data: { title: "Other" } });
    const foreign = await prisma.scene.create({
      data: { storyId: other.id, title: "Foreign", body: "text" },
    });

    // A draft story that has a start scene, and a published story that has none
    const draft = await prisma.story.create({ data: { title: "Draft" } });
    const d1 = await prisma.scene.create({
      data: { storyId: draft.id, title: "D1", body: "text", isEnding: true },
    });
    await prisma.story.update({ where: { id: draft.id }, data: { startSceneId: d1.id } });
    const noStart = await prisma.story.create({ data: { title: "No start", published: true } });

    Object.assign(ids, {
      story: story.id, a: a.id, b: b.id, choice: choice.id, play: play.id,
      foreign: foreign.id, draft: draft.id, noStart: noStart.id,
    });

    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  // [label, method, path, body, expected status]
  // path and body are functions when they need ids that only exist after setup
  const cases = [
    // ---- stories
    ["stories: list", "GET", () => "/api/stories", undefined, 200],
    ["stories: get one", "GET", () => `/api/stories/${ids.story}`, undefined, 200],
    ["stories: get missing", "GET", () => "/api/stories/999999", undefined, 404],
    ["stories: id is text", "GET", () => "/api/stories/abc", undefined, 400],
    ["stories: id is zero", "GET", () => "/api/stories/0", undefined, 400],
    ["stories: id is negative", "GET", () => "/api/stories/-1", undefined, 400],
    ["stories: id is a decimal", "GET", () => "/api/stories/1.5", undefined, 400],
    ["stories: id is far too large", "GET", () => "/api/stories/99999999999999999999", undefined, 400],
    ["stories: create with empty object", "POST", () => "/api/stories", {}, 400],
    ["stories: create with no body", "POST", () => "/api/stories", undefined, 400],
    ["stories: title is a number", "POST", () => "/api/stories", { title: 5 }, 400],
    ["stories: title is blank", "POST", () => "/api/stories", { title: "   " }, 400],
    ["stories: title too long", "POST", () => "/api/stories", { title: "x".repeat(101) }, 400],
    ["stories: summary is a number", "POST", () => "/api/stories", { title: "ok", summary: 5 }, 400],
    ["stories: create valid", "POST", () => "/api/stories", { title: "ok" }, 201],
    ["stories: patch with empty object", "PATCH", () => `/api/stories/${ids.story}`, {}, 400],
    ["stories: patch with no body", "PATCH", () => `/api/stories/${ids.story}`, undefined, 400],
    ["stories: patch with empty title", "PATCH", () => `/api/stories/${ids.story}`, { title: "" }, 400],
    ["stories: start scene is text", "PATCH", () => `/api/stories/${ids.story}`, { startSceneId: "x" }, 400],
    ["stories: start scene from another story", "PATCH", () => `/api/stories/${ids.story}`, () => ({ startSceneId: ids.foreign }), 400],
    ["stories: patch valid", "PATCH", () => `/api/stories/${ids.story}`, { summary: "updated" }, 200],
    ["stories: patch missing", "PATCH", () => "/api/stories/999999", { title: "x" }, 404],
    ["stories: delete missing", "DELETE", () => "/api/stories/999999", undefined, 404],
    ["stories: delete bad id", "DELETE", () => "/api/stories/abc", undefined, 400],
    ["stories: publish missing", "POST", () => "/api/stories/999999/publish", undefined, 404],
    ["stories: publish bad id", "POST", () => "/api/stories/abc/publish", undefined, 400],

    // ---- scenes
    ["scenes: list", "GET", () => `/api/stories/${ids.story}/scenes`, undefined, 200],
    ["scenes: list for missing story", "GET", () => "/api/stories/999999/scenes", undefined, 404],
    ["scenes: list with bad story id", "GET", () => "/api/stories/abc/scenes", undefined, 400],
    ["scenes: create with empty object", "POST", () => `/api/stories/${ids.story}/scenes`, {}, 400],
    ["scenes: create without body text", "POST", () => `/api/stories/${ids.story}/scenes`, { title: "t" }, 400],
    ["scenes: isEnding is text", "POST", () => `/api/stories/${ids.story}/scenes`, { title: "t", body: "b", isEnding: "yes" }, 400],
    ["scenes: create valid", "POST", () => `/api/stories/${ids.story}/scenes`, { title: "t", body: "b" }, 201],
    ["scenes: create in missing story", "POST", () => "/api/stories/999999/scenes", { title: "t", body: "b" }, 404],
    ["scenes: get one", "GET", () => `/api/scenes/${ids.a}`, undefined, 200],
    ["scenes: get missing", "GET", () => "/api/scenes/999999", undefined, 404],
    ["scenes: patch with empty object", "PATCH", () => `/api/scenes/${ids.a}`, {}, 400],
    ["scenes: patch with no body", "PATCH", () => `/api/scenes/${ids.a}`, undefined, 400],
    ["scenes: patch isEnding as text", "PATCH", () => `/api/scenes/${ids.a}`, { isEnding: "yes" }, 400],
    ["scenes: patch with empty title", "PATCH", () => `/api/scenes/${ids.a}`, { title: "" }, 400],
    ["scenes: patch valid", "PATCH", () => `/api/scenes/${ids.a}`, { body: "new text" }, 200],
    ["scenes: patch missing", "PATCH", () => "/api/scenes/999999", { title: "x" }, 404],
    ["scenes: delete missing", "DELETE", () => "/api/scenes/999999", undefined, 404],
    ["scenes: delete bad id", "DELETE", () => "/api/scenes/abc", undefined, 400],

    // ---- choices
    ["choices: create with empty object", "POST", () => `/api/scenes/${ids.a}/choices`, {}, 400],
    ["choices: create valid", "POST", () => `/api/scenes/${ids.a}/choices`, () => ({ text: "again", toSceneId: ids.b }), 201],
    ["choices: patch with empty object", "PATCH", () => `/api/choices/${ids.choice}`, {}, 400],
    ["choices: patch with no body", "PATCH", () => `/api/choices/${ids.choice}`, undefined, 400],
    ["choices: patch valid", "PATCH", () => `/api/choices/${ids.choice}`, { text: "renamed" }, 200],
    ["choices: patch missing", "PATCH", () => "/api/choices/999999", { text: "x" }, 404],
    ["choices: delete missing", "DELETE", () => "/api/choices/999999", undefined, 404],
    ["choices: delete bad id", "DELETE", () => "/api/choices/abc", undefined, 400],

    // ---- plays
    ["plays: start with empty object", "POST", () => "/api/plays", {}, 400],
    ["plays: story id is text", "POST", () => "/api/plays", { storyId: "abc" }, 400],
    ["plays: story does not exist", "POST", () => "/api/plays", { storyId: 999999 }, 404],
    ["plays: story is a draft", "POST", () => "/api/plays", () => ({ storyId: ids.draft }), 409],
    ["plays: story has no start scene", "POST", () => "/api/plays", () => ({ storyId: ids.noStart }), 409],
    ["plays: start valid", "POST", () => "/api/plays", () => ({ storyId: ids.story }), 201],
    ["plays: get missing", "GET", () => "/api/plays/999999", undefined, 404],
    ["plays: get bad id", "GET", () => "/api/plays/abc", undefined, 400],
    ["plays: move with empty object", "POST", () => `/api/plays/${ids.play}/choices`, {}, 400],
    ["plays: move in missing playthrough", "POST", () => "/api/plays/999999/choices", () => ({ choiceId: ids.choice }), 404],
    ["plays: move with bad playthrough id", "POST", () => "/api/plays/abc/choices", () => ({ choiceId: ids.choice }), 400],

    // ---- routes that do not exist
    ["unknown GET route", "GET", () => "/api/nope", undefined, 404],
    ["unknown POST route", "POST", () => "/api/nope", {}, 404],
    ["unsupported method on a real path", "DELETE", () => "/api/stories", undefined, 404],
  ];

  for (const [label, method, path, body, status] of cases) {
    it(`${label}: ${method} answers ${status}`, async () => {
      const res = await send(method, path(), resolve(body));
      assert.equal(res.status, status, `${method} ${path()} answered ${res.status}: ${res.text}`);
      if (status >= 400) {
        assert.equal(typeof res.body?.error, "string", "an error response must carry an error message");
      }
    });
  }

  it("broken JSON in the body answers 400", async () => {
    const res = await send("POST", "/api/stories", undefined, "{bad");
    assert.equal(res.status, 400);
    assert.match(res.body.error, /JSON/);
  });
});