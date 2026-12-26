import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";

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
  if (!Number.isInteger(storyId) || storyId <= 0) {
    throw new HttpError(400, "validation failed", { storyId: "is required and must be a story id" });
  }

  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story) throw new HttpError(404, "story not found");
  if (story.startSceneId === null) {
    throw new HttpError(409, "this story has no start scene");
  }

  // The server decides where the player starts. The client never sends a scene.
  const play = await prisma.playthrough.create({
    data: { storyId, currentSceneId: story.startSceneId },
  });
  return getPlay(play.id);
}

// B8: NAIVE VERSION. It advances without checking that the choice leaves the
// player's current scene. A player could jump anywhere. Rule 2 will fix this.
export async function makeMove(playId, body) {
  const raw = body?.choiceId;
  const choiceId = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (!Number.isInteger(choiceId) || choiceId <= 0) {
    throw new HttpError(400, "validation failed", { choiceId: "is required and must be a choice id" });
  }

  const play = await prisma.playthrough.findUnique({ where: { id: playId } });
  if (!play) throw new HttpError(404, "playthrough not found");

  const choice = await prisma.choice.findUnique({ where: { id: choiceId } });
  if (!choice) throw new HttpError(404, "choice not found");

  // TODO (Rule 2): refuse with 409 unless choice.fromSceneId === play.currentSceneId
  await prisma.playthrough.update({
    where: { id: playId },
    data: { currentSceneId: choice.toSceneId },
  });
  return getPlay(playId);
}