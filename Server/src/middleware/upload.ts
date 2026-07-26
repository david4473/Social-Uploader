import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import multer from "multer";

import { config } from "../config.js";

fs.mkdirSync(config.uploadDir, { recursive: true });

const supportedVideoTypes = new Set(["video/mp4", "video/quicktime", "video/webm"]);
const diskStorage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, config.uploadDir),
    filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, `${crypto.randomUUID()}${extension}`);
    }
});

export const uploadMiddleware = multer({
    storage: diskStorage,
    limits: { fileSize: config.maxUploadBytes, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (!supportedVideoTypes.has(file.mimetype)) {
            callback(new Error("Unsupported video format. Upload an MP4, MOV, or WebM file."));
            return;
        }

        callback(null, true);
    }
});
