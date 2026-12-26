import { Router } from "express";
import * as choiceService from "../services/choiceService.js";
import { parseId } from "../utils/parseId.js";

const router = Router();

router.post("/scenes/:id/choices", async (req, res) => {
  const choice = await choiceService.createChoice(parseId(req.params.id), req.body);
  res.status(201).json(choice);
});

router.patch("/choices/:id", async (req, res) => {
  res.json(await choiceService.updateChoice(parseId(req.params.id), req.body));
});

router.delete("/choices/:id", async (req, res) => {
  await choiceService.deleteChoice(parseId(req.params.id));
  res.status(204).end();
});

export default router;