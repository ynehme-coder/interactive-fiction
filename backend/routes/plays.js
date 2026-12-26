import { Router } from "express";
import * as playService from "../services/playService.js";
import { parseId } from "../utils/parseId.js";

const router = Router();

router.post("/", async (req, res) => {
  res.status(201).json(await playService.startPlay(req.body));
});

router.get("/:id", async (req, res) => {
  res.json(await playService.getPlay(parseId(req.params.id)));
});

router.post("/:id/choices", async (req, res) => {
  res.json(await playService.makeMove(parseId(req.params.id), req.body));
});

export default router;