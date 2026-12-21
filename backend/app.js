import express from "express";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(express.json());

app.use(express.static("frontend"));

app.get("/api/health", (req, res) => {
    res.json({ status : "ok" });
})

// import { parseId } from "./utils/parseId.js";
// app.get("/api/_test/:id", (req, res) => res.json({ id: parseId(req.params.id) }));

app.use(notFound);
app.use(errorHandler);

export default app