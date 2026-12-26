import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";
import { checkString, throwIfErrors } from "../utils/validators.js";

// RULE 1: a choice stays inside its story.
// Its own small function so it can be unit-tested and reused by create and update.
export function assertSameStory(fromScene, toScene) {
  if (toScene.storyId !== fromScene.storyId) {
    throw new HttpError(400, "a choice must lead to a scene of the same story", {
      toSceneId: "belongs to a different story",
    });
  }
}

// toSceneId may arrive as a number or a numeric string (from a form select).
// Returns a positive integer, or null if it is not one.
function parseSceneId(raw) {
  const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  return Number.isInteger(value) && value > 0 ? value : null;
}

export async function createChoice(fromSceneId, body) {
  const errors = {};
  checkString(errors, "text", body?.text, { required: true, max: 200 });
  const toSceneId = parseSceneId(body?.toSceneId);
  if (toSceneId === null) errors.toSceneId = "is required and must be a scene id";
  throwIfErrors(errors);

  const fromScene = await prisma.scene.findUnique({ where: { id: fromSceneId } });
  if (!fromScene) throw new HttpError(404, "scene not found");

  const toScene = await prisma.scene.findUnique({ where: { id: toSceneId } });
  if (!toScene) {
    throw new HttpError(400, "validation failed", { toSceneId: "scene does not exist" });
  }

  assertSameStory(fromScene, toScene); // Rule 1

  return prisma.choice.create({
    data: { text: body.text.trim(), fromSceneId, toSceneId },
  });
}

export async function updateChoice(id, body) {
  const errors = {};
  checkString(errors, "text", body?.text, { nonEmpty: true, max: 200 });

  let toSceneId;
  if (body?.toSceneId !== undefined) {
    toSceneId = parseSceneId(body.toSceneId);
    if (toSceneId === null) errors.toSceneId = "must be a scene id";
  }
  throwIfErrors(errors);

  if (body.text === undefined && body.toSceneId === undefined) {
    throw new HttpError(400, "at least one field is required");
  }

  const choice = await prisma.choice.findUnique({
    where: { id },
    include: { fromScene: true },
  });
  if (!choice) throw new HttpError(404, "choice not found");

  const data = {};
  if (body.text !== undefined) data.text = body.text.trim();

  if (toSceneId !== undefined) {
    const toScene = await prisma.scene.findUnique({ where: { id: toSceneId } });
    if (!toScene) {
      throw new HttpError(400, "validation failed", { toSceneId: "scene does not exist" });
    }
    assertSameStory(choice.fromScene, toScene); // Rule 1 again: the target changed
    data.toSceneId = toSceneId;
  }

  return prisma.choice.update({ where: { id }, data });
}

export async function deleteChoice(id) {
  await prisma.choice.delete({ where: { id } }); // missing choice → P2025 → 404
}