import express from "express"
import { randomUUID } from "node:crypto";
import { healthRouter } from "./health.js";

type Task = {
    id: string;
    title: string;
    done: boolean;
    created_at: string;
    updated_at: string;
};


const app = express()
const port = Number(process.env.PORT) || 3009;
const tasks = new Map<string, Task>();


app.use(express.json());
app.use(healthRouter);


app.get("/tasks", (req, res) => {
    res.json([...tasks.values()]);
})

app.get("/tasks/:id", (req, res) => {
    const task = tasks.get(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found"});
    res.json(task);
});


app.post("/tasks", (req, res) => {
    const title = req.body?.title;
    if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ error: "title is required" });
    }

    const now = new Date().toISOString();
    const task: Task = {
        id: randomUUID(),
        title: title.trim(),
        done: false,
        created_at: now,
        updated_at: now,
    };
    tasks.set(task.id, task);
    res.status(201).json(task);
});

app.patch("/tasks/:id", (req, res) => {
    const task = tasks.get(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const { title, done } = req.body ?? {};
    if (title !== undefined && (typeof title !== "string"  || !title.trim())) {
        return res.status(400).json({ error: "title must be a non-empty string" });
    }
    if (done !== undefined && typeof done !== "boolean") {
        return res.status(400).json({ error: "done must be a bolean"});
    }

    if (title !== undefined) task.title = title.trim();
    if (done !== undefined) task.done = done;
    task.updated_at = new Date().toISOString();
    res.json(task);
});


app.delete("/tasks/:id", (req, res) => {
    if (!tasks.delete(req.params.id)) {
        return res.status(404).json({ error: "Task noe found" });
    }
    res.status(204).end();
});


app.listen(port, "0.0.0.0", () => {
    console.log(`API running on port ${port}`);
});