import express, { NextFunction, Request, Response } from "express";
import { healthRouter } from "./health.js";
import { pool } from "./db.js";
import { registerShutdown } from "./shutdown.js";

type Task = {
    id: string;
    title: string;
    done: boolean;
    created_at: string;
    updated_at: string;
};


const app = express()
const port = Number(process.env.PORT) || 3009;


app.use(express.json());
app.use(healthRouter);


const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};



app.get("/tasks", wrap(async(req, res) => {
    const { rows } = await pool.query("SELECT * FROM tasks ORDER BY created_at");
    res.json(rows);
}));

app.get("/tasks/:id", wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!UUID.test(id)) return res.status(404).json({ error: "Task not found" });
  const { rows } = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
  if (!rows[0]) return res.status(404).json({ error: "Task not found" });
  res.json(rows[0]);
}));


app.post("/tasks", wrap(async (req, res) => {
  const title = req.body?.title;
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "title is required" });
  }
  const { rows } = await pool.query(
    "INSERT INTO tasks (title) VALUES ($1) RETURNING *",
    [title.trim()],
  );
  res.status(201).json(rows[0]);
}));


app.patch("/tasks/:id", wrap(async (req, res) => {
  const id = String(req.params.id);
  if (!UUID.test(id)) return res.status(404).json({ error: "Task not found" });

  const { title, done } = req.body ?? {};
  if (title !== undefined && (typeof title !== "string" || !title.trim())) {
    return res.status(400).json({ error: "title must be a non-empty string" });
  }
  if (done !== undefined && typeof done !== "boolean") {
    return res.status(400).json({ error: "done must be a boolean" });
  }

  const { rows } = await pool.query(
    `UPDATE tasks
        SET title = COALESCE($2, title),
            done = COALESCE($3, done),
            updated_at = now()
      WHERE id = $1
      RETURNING *`,
    [id, title?.trim() ?? null, done ?? null],
  );
  if (!rows[0]) return res.status(404).json({ error: "Task not found" });
  res.json(rows[0]);
}));


app.delete("/tasks/:id", wrap(async (req, res) => {
  const id = String(req.params.id);
  if (!UUID.test(id)) return res.status(404).json({ error: "Task not found" });
  const result = await pool.query("DELETE FROM tasks WHERE id = $1", [id]);
  if (result.rowCount === 0) return res.status(404).json({ error: "Task not found" });
  res.status(204).end();
}));


async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title      text NOT NULL,
      done       boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const server = app.listen(port, "0.0.0.0", () => console.log(`API running on port ${port}`));
  registerShutdown(server);
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});const broken: number = "not a number";
