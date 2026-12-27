import { prisma } from "../db.js";
import { HttpError } from "../utils/HttpError.js";
import { checkString, throwIfErrors } from "../utils/validators.js";
import { validateStoryGraph, isPublishable } from "./graphValidator.js";

const DEFAULT_PER_PAGE = 10;
const MAX_PER_PAGE = 50;

// Query values arrive as strings (or undefined). Convert safely.
function toPositiveInt(value, fallback) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

export async function listStories(query) {
  const page = toPositiveInt(query.page, 1);
  // The cap: one caller cannot request everything
  const perPage = Math.min(toPositiveInt(query.perPage, DEFAULT_PER_PAGE), MAX_PER_PAGE);

  const where = {};
  if (typeof query.q === "string" && query.q.trim() !== "") {
    where.title = { contains: query.q.trim() };
  }
  if (query.published === "true" || query.published === "false") {
    where.published = query.published === "true";
  } else if (query.published !== undefined && query.published !== "") {
    throw new HttpError(400, "published must be true or false");
  }

  const [data, total] = await Promise.all([
    prisma.story.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.story.count({ where }),
  ]);

  return { data, page, perPage, total, totalPages: Math.ceil(total / perPage) };
}

export async function createStory(body) {
  const errors = {};
  checkString(errors, "title", body?.title, { required: true, max: 100 });
  checkString(errors, "summary", body?.summary, { max: 500 });
  throwIfErrors(errors);

  return prisma.story.create({
    data: { title: body.title.trim(), summary: body.summary?.trim() ?? "" },
  });
}

export async function getStory(id) {
  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      scenes: { select: { id: true, title: true, isEnding: true }, orderBy: { id: "asc" } },
    },
  });
  if (!story) throw new HttpError(404, "story not found");
  return story;
}

export async function updateStory(id, body) {
  const errors = {};
  checkString(errors, "title", body?.title, { nonEmpty: true, max: 100 });
  checkString(errors, "summary", body?.summary, { max: 500 });
  throwIfErrors(errors);

  const data = {};
  if (body.title !== undefined) data.title = body.title.trim();
  if (body.summary !== undefined) data.summary = body.summary.trim();

  if (body.startSceneId !== undefined) {
    if (body.startSceneId === null) {
      data.startSceneId = null;
    } else {
      const sceneId = Number(body.startSceneId);
      if (!Number.isSafeInteger(sceneId) || sceneId <= 0) {
        throw new HttpError(400, "validation failed", {
          startSceneId: "must be a scene id or null",
        });
      }
      // Same idea as Rule 1: the start scene must belong to THIS story
      const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
      if (!scene || scene.storyId !== id) {
        throw new HttpError(400, "validation failed", {
          startSceneId: "must be a scene of this story",
        });
      }
      data.startSceneId = sceneId;
    }
  }

  if (Object.keys(data).length === 0) {
    throw new HttpError(400, "at least one field is required");
  }

  // A missing story makes Prisma throw P2025, which the error handler turns into 404
  return prisma.story.update({ where: { id }, data });
}

export async function deleteStory(id) {
  await prisma.story.delete({ where: { id } }); // P2025 → 404 automatically
}

export async function publishStory(id) {
  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      scenes: { select: { id: true, title: true, isEnding: true }, orderBy: { id: "asc" } },
    },
  });
  if (!story) throw new HttpError(404, "story not found");

  const choices = await prisma.choice.findMany({
    where: { fromScene: { storyId: id } },
    select: { fromSceneId: true, toSceneId: true },
  });

  // RULE 3: refuse to publish a broken graph, and say exactly what is wrong
  const result = validateStoryGraph({
    scenes: story.scenes,
    choices,
    startSceneId: story.startSceneId,
  });
  if (!isPublishable(result)) {
    throw new HttpError(409, "this story cannot be published", result);
  }

  return prisma.story.update({ where: { id }, data: { published: true } });
}