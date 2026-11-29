import express from "express";

const app = express();

app.use(express.json());

app.use(express.static("frontend"));

app.get("/api/health", (req, res) => {
    res.json({ status : "ok" });
})

export default app