import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";
import { assertLegalMove } from "./moveRules.js";

// What the player screen receives. Note: choices carry only id and text,
// never toSceneId. The browser must not learn where a choice leads.
function toView(play) {
  const { choicesFrom, ...scene } = play.currentScene;
  return {
    id: play.id,
    storyId: play.storyId,
    currentScene: {
      id: scene.id,
      title: scene.title,
      body: scene.body,
      isEnding: scene.isEnding,
      choices: choicesFrom,
    },
  };
}

export async function getPlay(id) {
  const play = await prisma.playthrough.findUnique({
    where: { id },
    include: {
      currentScene: {
        include: {
          choicesFrom: { select: { id: true, text: true }, orderBy: { id: "asc" } },
        },
      },
    },
  });
  if (!play) throw new HttpError(404, "playthrough not found");
  return toView(play);
}

export async function startPlay(body) {
  const raw = body?.storyId;
  const storyId = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (!Number.isSafeInteger(storyId) || storyId <= 0) {
    throw new HttpError(400, "validation failed", { storyId: "is required and must be a story id" });
  }

  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story) throw new HttpError(404, "story not found");
  if (!story.published) throw new HttpError(409, "this story is not published yet");
  if (story.startSceneId === null) {
    throw new HttpError(409, "this story has no start scene");
  }

  // The server decides where the player starts. The client never sends a scene.
  const play = await prisma.playthrough.create({
    data: { storyId, currentSceneId: story.startSceneId },
  });
  return getPlay(play.id);
}

export async function makeMove(playId, body) {
  // 1) The only input we accept is a choice id (400 if it is not one)
  const raw = body?.choiceId;
  const choiceId = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (!Number.isSafeInteger(choiceId) || choiceId <= 0) {
    throw new HttpError(400, "validation failed", { choiceId: "is required and must be a choice id" });
  }

  // 2) Load the truth from the database (404 if either is missing)
  const play = await prisma.playthrough.findUnique({ where: { id: playId } });
  if (!play) throw new HttpError(404, "playthrough not found");

  const choice = await prisma.choice.findUnique({
    where: { id: choiceId },
    include: { fromScene: true },
  });
  if (!choice) throw new HttpError(404, "choice not found");

  // 3) RULE 2: refuse an illegal move (409). Nothing has been written yet.
  assertLegalMove(play, choice);

  // 4) Advance, but only if the playthrough is still where we read it. Two requests
  //    arriving together cannot both move the same position from the same scene.
  const result = await prisma.playthrough.updateMany({
    where: { id: playId, currentSceneId: play.currentSceneId },
    data: { currentSceneId: choice.toSceneId },
  });
  if (result.count === 0) {
    throw new HttpError(409, "the playthrough moved while this request was running; try again");
  }

  return getPlay(playId);
}