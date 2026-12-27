import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateStoryGraph, isPublishable } from "../../services/graphValidator.js";

const scene = (id, title, isEnding = false) => ({ id, title, isEnding });
const choice = (fromSceneId, toSceneId) => ({ fromSceneId, toSceneId });

describe("validateStoryGraph (Rule 3)", () => {
  it("accepts a story where every scene is reachable and nothing dead-ends", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Start"), scene(2, "Middle"), scene(3, "End", true)],
      choices: [choice(1, 2), choice(2, 3)],
      startSceneId: 1,
    });
    assert.deepEqual(result, { noStartScene: false, unreachable: [], deadEnds: [] });
    assert.equal(isPublishable(result), true);
  });

  it("reports a scene nobody can reach", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Start"), scene(2, "End", true), scene(3, "Attic")],
      choices: [choice(1, 2), choice(3, 1)], // the attic leads out, but nothing leads in
      startSceneId: 1,
    });
    assert.deepEqual(result.unreachable, [{ id: 3, title: "Attic" }]);
    assert.deepEqual(result.deadEnds, []);
    assert.equal(isPublishable(result), false);
  });

  it("reports a dead end: no choices and not an ending", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Start"), scene(2, "Cellar"), scene(3, "End", true)],
      choices: [choice(1, 2), choice(1, 3)],
      startSceneId: 1,
    });
    assert.deepEqual(result.deadEnds, [{ id: 2, title: "Cellar" }]);
    assert.deepEqual(result.unreachable, []);
    assert.equal(isPublishable(result), false);
  });

  it("reports a missing start scene", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Only", true)],
      choices: [],
      startSceneId: null,
    });
    assert.equal(result.noStartScene, true);
    assert.deepEqual(result.unreachable, []); // nothing to walk from, so nothing is "unreachable"
    assert.equal(isPublishable(result), false);
  });

  it("treats a start scene that is not in the story as missing", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Only", true)],
      choices: [],
      startSceneId: 99,
    });
    assert.equal(result.noStartScene, true);
  });

  it("terminates on a cycle and still finds the exit", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "A"), scene(2, "B"), scene(3, "End", true)],
      choices: [choice(1, 2), choice(2, 1), choice(2, 3)], // A and B lead back to each other
      startSceneId: 1,
    });
    assert.deepEqual(result, { noStartScene: false, unreachable: [], deadEnds: [] });
  });

  it("accepts a cycle with no exit: Rule 3 only asks for reachability and dead ends", () => {
    // Documents the rule as written: nothing here is unreachable or a dead end.
    const result = validateStoryGraph({
      scenes: [scene(1, "A"), scene(2, "B")],
      choices: [choice(1, 2), choice(2, 1)],
      startSceneId: 1,
    });
    assert.equal(isPublishable(result), true);
  });

  it("lists a scene in both lists when it is unreachable and a dead end", () => {
    const result = validateStoryGraph({
      scenes: [scene(1, "Start", true), scene(2, "Lost")],
      choices: [],
      startSceneId: 1,
    });
    assert.deepEqual(result.unreachable, [{ id: 2, title: "Lost" }]);
    assert.deepEqual(result.deadEnds, [{ id: 2, title: "Lost" }]);
  });
});