import pg from "pg";

export const pool = new pg.Pool({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER ?? "postgres",
  password: process.env.DB_PASSWORD ?? "devpass",
  database: process.env.DB_NAME ?? "tasks",
});

pool.on("error", (err) => console.error("DB pool error:", err.message));
