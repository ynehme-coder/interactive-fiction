import { Router } from "express";
import * as sceneService from "../services/sceneService.js";
import { parseId } from "../utils/parseId.js";

const router = Router();

router.get("/stories/:storyId/scenes", async (req, res) => {
  res.json(await sceneService.listScenes(parseId(req.params.storyId, "storyId")));
});

router.post("/stories/:storyId/scenes", async (req, res) => {
  const scene = await sceneService.createScene(parseId(req.params.storyId, "storyId"), req.body);
  res.status(201).json(scene);
});

router.get("/scenes/:id", async (req, res) => {
  res.json(await sceneService.getScene(parseId(req.params.id)));
});

router.patch("/scenes/:id", async (req, res) => {
  res.json(await sceneService.updateScene(parseId(req.params.id), req.body));
});

router.delete("/scenes/:id", async (req, res) => {
  await sceneService.deleteScene(parseId(req.params.id));
  res.status(204).end();
});

export default router;