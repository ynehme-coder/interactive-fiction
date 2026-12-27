import express from "express";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import storiesRouter from "./routes/stories.js";
import scenesRouter from "./routes/scene.js";
import choicesRouter from "./routes/choices.js";
import playsRouter from "./routes/plays.js";

const app = express();

app.use(express.json());

// Express 5 leaves req.body undefined when a request has no body: treat it as empty
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

app.use(express.static("frontend"));

app.get("/api/health", (req, res) => {
    res.json({ status : "ok" });
})

app.use("/api/stories", storiesRouter);
app.use("/api", scenesRouter);
app.use("/api", choicesRouter);
app.use("/api/plays", playsRouter);

// import { parseId } from "./utils/parseId.js";
// app.get("/api/_test/:id", (req, res) => res.json({ id: parseId(req.params.id) }));

app.use(notFound);
app.use(errorHandler);

export default app