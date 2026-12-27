import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertSameStory } from "../../services/choiceRules.js";

describe("assertSameStory (Rule 1)", () => {
  it("accepts a target in the same story", () => {
    assert.doesNotThrow(() => assertSameStory({ storyId: 1 }, { storyId: 1 }));
  });

  it("refuses a target in another story with a 400 naming the field", () => {
    assert.throws(
      () => assertSameStory({ storyId: 1 }, { storyId: 2 }),
      (error) => {
        assert.equal(error.status, 400);
        assert.equal(error.details.toSceneId, "belongs to a different story");
        return true;
      }
    );
  });
});