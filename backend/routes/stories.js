import { Router } from "express";
import * as storyService from "../services/storyService.js";
import { parseId } from "../utils/parseId.js";

const router = Router();

router.get("/", async (req, res) => {
  res.json(await storyService.listStories(req.query));
});

router.post("/", async (req, res) => {
  res.status(201).json(await storyService.createStory(req.body));
});

router.get("/:id", async (req, res) => {
  res.json(await storyService.getStory(parseId(req.params.id)));
});

router.patch("/:id", async (req, res) => {
  res.json(await storyService.updateStory(parseId(req.params.id), req.body));
});

router.delete("/:id", async (req, res) => {
  await storyService.deleteStory(parseId(req.params.id));
  res.status(204).end();
});

router.post("/:id/publish", async (req, res) => {
  res.json(await storyService.publishStory(parseId(req.params.id)));
});

export default router;