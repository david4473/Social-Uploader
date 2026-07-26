import crypto from "node:crypto";

import type { Router } from "express";

import type { VideoUpload } from "../domain.js";
import { uploadMiddleware } from "../middleware/upload.js";
import { createUploadJob, enqueueJob } from "../services/jobs.js";
import { uploads } from "../store.js";
import {
    jobsForUpload,
    normalizeText,
    parsePlatforms,
    parseTags,
    removeFile,
    toPublicUpload
} from "../uploads.js";

export function registerUploadRoutes(router: Router) {
    router.get("/api/uploads", (_req, res) => {
        const items = [...uploads.values()].map((item) => ({
            ...toPublicUpload(item),
            jobs: jobsForUpload(item.id)
        }));
        res.json({ uploads: items });
    });

    router.post("/api/uploads", uploadMiddleware.single("video"), (req, res) => {
        const uploadedFile = req.file;

        if (!uploadedFile) {
            res.status(400).json({
                error: "missing_video",
                message: "Attach a video file using the video field."
            });
            return;
        }

        const platformResult = parsePlatforms(req.body?.platforms);
        if (!platformResult.ok) {
            removeFile(uploadedFile.path);
            res.status(400).json({ error: "invalid_platforms", message: platformResult.message });
            return;
        }

        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const videoUpload: VideoUpload = {
            id,
            originalName: uploadedFile.originalname,
            storedName: uploadedFile.filename,
            path: uploadedFile.path,
            mimeType: uploadedFile.mimetype,
            size: uploadedFile.size,
            caption: normalizeText(req.body?.caption, 2200),
            title: normalizeText(req.body?.title, 100),
            tags: parseTags(req.body?.tags),
            platforms: platformResult.platforms,
            status: "queued",
            createdAt
        };

        uploads.set(id, videoUpload);
        const jobs = platformResult.platforms.map((platform) =>
            createUploadJob(id, platform, createdAt)
        );
        res.status(201).json({ upload: toPublicUpload(videoUpload), jobs });
    });

    router.get("/api/uploads/:uploadId", (req, res) => {
        const upload = uploads.get(req.params.uploadId);
        if (!upload) {
            res.status(404).json({ error: "upload_not_found" });
            return;
        }

        res.json({ upload: toPublicUpload(upload), jobs: jobsForUpload(upload.id) });
    });

    router.post("/api/uploads/:uploadId/publish", (req, res) => {
        const upload = uploads.get(req.params.uploadId);
        if (!upload) {
            res.status(404).json({ error: "upload_not_found" });
            return;
        }

        const jobs = jobsForUpload(upload.id).map((job) => enqueueJob(job));
        res.status(202).json({ upload: toPublicUpload(upload), jobs });
    });
}
