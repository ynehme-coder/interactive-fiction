import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertLegalMove } from "../../services/moveRules.js";

const play = { storyId: 1, currentSceneId: 10 };

function refusedWith409(error) {
  assert.equal(error.status, 409);
  return true; // assert.throws needs a true return to accept the error
}

describe("assertLegalMove (Rule 2)", () => {
  it("accepts a choice that leaves the current scene", () => {
    const choice = { fromSceneId: 10, fromScene: { storyId: 1 } };
    assert.doesNotThrow(() => assertLegalMove(play, choice));
  });

  it("refuses a choice that leaves a different scene", () => {
    const choice = { fromSceneId: 11, fromScene: { storyId: 1 } };
    assert.throws(() => assertLegalMove(play, choice), refusedWith409);
  });

  it("refuses a choice that belongs to a different story", () => {
    const choice = { fromSceneId: 10, fromScene: { storyId: 2 } };
    assert.throws(() => assertLegalMove(play, choice), refusedWith409);
  });
});