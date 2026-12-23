import type { Server } from "node:http";
import { pool } from "./db.js";


export function registerShutdown(server: Server) {
    let shuttingDown = false;


    const shutdown = (signal: string) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`${signal} received, shutting down`);

        // safety net: never hang past Docker's 10s grace period
        setTimeout(() => {
            console.error("Found exit after timeout");
            process.exit(1);
        },8000).unref();

        // stop accepting new connection, let in-flight requests finish
        server.close(async () => {
            try {
                await pool.end();
            } catch (err) {
                console.error("Error closing DB pool:", err)
            }
            console.log("Shutdown complete");
            process.exit(0);
        });
        server.closeIdleConnections();
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
}