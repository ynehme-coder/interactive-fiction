import { HttpError } from "../utils/HttpError.js";

// RULE 2: a move must be legal.
// The player's position comes from the database (play.currentSceneId), never from
// the browser. The only thing the client sends is a choice id, and this function
// checks that the choice actually leaves the scene the player is standing on.
//
// `play` is a Playthrough row; `choice` is a Choice row loaded with its fromScene.
// 409, not 400: the request is well-formed and the choice exists. What is wrong is
// that it conflicts with the playthrough's current state.
export function assertLegalMove(play, choice) {
  if (choice.fromScene.storyId !== play.storyId) {
    throw new HttpError(409, "this choice belongs to a different story");
  }
  if (choice.fromSceneId !== play.currentSceneId) {
    throw new HttpError(409, "this choice does not leave the current scene");
  }
}