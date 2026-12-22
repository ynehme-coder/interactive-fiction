import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";
import { checkString, checkBoolean, throwIfErrors } from "../utils/validators.js";

async function requireStory(storyId) {
  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story) throw new HttpError(404, "story not found");
  return story;
}

export async function listScenes(storyId) {
  await requireStory(storyId);
  return prisma.scene.findMany({ where: { storyId }, orderBy: { id: "asc" } });
}

export async function createScene(storyId, body) {
  const errors = {};
  checkString(errors, "title", body?.title, { required: true, max: 100 });
  checkString(errors, "body", body?.body, { required: true, max: 5000 });
  checkBoolean(errors, "isEnding", body?.isEnding);
  throwIfErrors(errors);

  await requireStory(storyId);
  return prisma.scene.create({
    data: {
      storyId,
      title: body.title.trim(),
      body: body.body.trim(),
      isEnding: body.isEnding ?? false,
    },
  });
}

export async function getScene(id) {
  const scene = await prisma.scene.findUnique({
    where: { id },
    include: {
      choicesFrom: { select: { id: true, text: true, toSceneId: true }, orderBy: { id: "asc" } },
    },
  });
  if (!scene) throw new HttpError(404, "scene not found");

  // The API contract calls them "choices", not "choicesFrom"
  const { choicesFrom, ...rest } = scene;
  return { ...rest, choices: choicesFrom };
}

export async function updateScene(id, body) {
  const errors = {};
  checkString(errors, "title", body?.title, { nonEmpty: true, max: 100 });
  checkString(errors, "body", body?.body, { nonEmpty: true, max: 5000 });
  checkBoolean(errors, "isEnding", body?.isEnding);
  throwIfErrors(errors);

  const data = {};
  if (body.title !== undefined) data.title = body.title.trim();
  if (body.body !== undefined) data.body = body.body.trim();
  if (body.isEnding !== undefined) data.isEnding = body.isEnding;
  if (Object.keys(data).length === 0) {
    throw new HttpError(400, "at least one field is required");
  }

  return prisma.scene.update({ where: { id }, data }); // missing scene → P2025 → 404
}

export async function deleteScene(id) {
  // Deliberate decision (Level 16): the database cascades. Choices leaving or
  // entering this scene and playthroughs sitting on it are deleted with it; if
  // it was the story's start scene, startSceneId becomes null (SetNull).
  await prisma.scene.delete({ where: { id } }); // missing scene → P2025 → 404
}