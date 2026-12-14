import app from "./app.js";
import storiesRouter from "./routes/stories.js"
import scenesRouter from "./routes/scene.js"

const PORT = process.env.port || 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
})

//STORIES CRUD 
app.use('/api/stories', storiesRouter);
app.use('/api', scenesRouter);
