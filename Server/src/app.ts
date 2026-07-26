import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { allowedWebOrigins } from "./config.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerJobRoutes } from "./routes/jobs.js";
import { registerPlatformRoutes } from "./routes/platforms.js";
import { registerUploadRoutes } from "./routes/uploads.js";

export function createApp() {
    const app = express();

    app.use(helmet());
    app.use(cors({
        origin(origin, callback) {
            if (!origin || allowedWebOrigins.has(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error(`Origin ${origin} is not allowed by CORS.`));
        },
        credentials: true
    }));
    app.use(express.json({ limit: "2mb" }));
    app.use(morgan("dev"));

    app.get("/health", (_req, res) => {
        res.json({ ok: true, service: "social-uploader-api" });
    });

    registerPlatformRoutes(app);
    registerUploadRoutes(app);
    registerJobRoutes(app);
    registerAuthRoutes(app);

    return app;
}
