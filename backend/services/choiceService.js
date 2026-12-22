import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";
import { checkString, throwIfErrors } from "../utils/validators.js";

// RULE 1: a choice stays inside its story.
// Kept as its own small function so it can be unit-tested and reused by PATCH.
export function assertSameStory(fromScene, toScene) {
  if (toScene.storyId !== fromScene.storyId) {
    throw new HttpError(400, "a choice must lead to a scene of the same story", {
      toSceneId: "belongs to a different story",
    });
  }
}

export async function createChoice(fromSceneId, body) {
  // 1) Validate the shape of the input (400)
  const errors = {};
  checkString(errors, "text", body?.text, { required: true, max: 200 });

  // toSceneId may arrive as a number or a numeric string (from a form select)
  const raw = body?.toSceneId;
  const toSceneId = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (!Number.isInteger(toSceneId) || toSceneId <= 0) {
    errors.toSceneId = "is required and must be a scene id";
  }
  throwIfErrors(errors);

  // 2) The scene the choice leaves must exist (404)
  const fromScene = await prisma.scene.findUnique({ where: { id: fromSceneId } });
  if (!fromScene) throw new HttpError(404, "scene not found");

  // 3) The target scene must exist (400: the input points at nothing)
  const toScene = await prisma.scene.findUnique({ where: { id: toSceneId } });
  if (!toScene) {
    throw new HttpError(400, "validation failed", { toSceneId: "scene does not exist" });
  }

  // 4) Rule 1: the target must belong to the same story (400)
  assertSameStory(fromScene, toScene);

  return prisma.choice.create({
    data: { text: body.text.trim(), fromSceneId, toSceneId },
  });
}

export async function deleteChoice(id) {
  await prisma.choice.delete({ where: { id } }); // missing choice → P2025 → 404
}