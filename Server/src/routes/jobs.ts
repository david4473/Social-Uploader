import type { Router } from "express";

import { platformConfig } from "../platforms.js";
import {
    enqueueJob,
    removeQueuedJob,
    tokenForPlatform,
    updateJob
} from "../services/jobs.js";
import { uploadJobs } from "../store.js";

export function registerJobRoutes(router: Router) {
    router.get("/api/jobs", (_req, res) => {
        res.json({ jobs: [...uploadJobs.values()] });
    });

    router.post("/api/jobs/:jobId/run", (req, res) => {
        const job = uploadJobs.get(req.params.jobId);
        if (!job) {
            res.status(404).json({ error: "job_not_found" });
            return;
        }

        const queuedJob = enqueueJob(job);
        res.status(queuedJob.status === "queued" ? 202 : 400).json({ job: queuedJob });
    });

    router.post("/api/jobs/:jobId/cancel", (req, res) => {
        const job = uploadJobs.get(req.params.jobId);
        if (!job) {
            res.status(404).json({ error: "job_not_found" });
            return;
        }

        if (job.status === "published" || job.status === "publishing") {
            res.status(400).json({ job, error: "job_not_cancellable" });
            return;
        }

        removeQueuedJob(job.id);
        res.json({ job: updateJob(job, "cancelled", "Publishing was cancelled.") });
    });

    router.post("/api/jobs/:jobId/retry", (req, res) => {
        const job = uploadJobs.get(req.params.jobId);
        if (!job) {
            res.status(404).json({ error: "job_not_found" });
            return;
        }

        if (job.status !== "failed" && job.status !== "cancelled" && job.status !== "blocked") {
            res.status(400).json({ job, error: "job_not_retryable" });
            return;
        }

        const hasToken = Boolean(tokenForPlatform(job.platform));
        const resetJob = updateJob(
            job,
            hasToken ? "ready" : "blocked",
            hasToken
                ? "Ready to publish."
                : `Connect ${platformConfig[job.platform].name} before publishing.`,
            undefined,
            undefined,
            { attempts: 0, finishedAt: undefined, startedAt: undefined }
        );
        const queuedJob = enqueueJob(resetJob);
        res.status(queuedJob.status === "queued" ? 202 : 400).json({ job: queuedJob });
    });
}
