import { HttpError } from "../utils/HttpError.js";

// RULE 1: a choice stays inside its story.
// Pure function: no database, so it can be unit-tested alone.
// 400, not 409: the request is invalid by itself, whatever the state of the data.
export function assertSameStory(fromScene, toScene) {
  if (toScene.storyId !== fromScene.storyId) {
    throw new HttpError(400, "a choice must lead to a scene of the same story", {
      toSceneId: "belongs to a different story",
    });
  }
}