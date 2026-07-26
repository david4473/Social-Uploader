import crypto from "node:crypto";

import { config } from "../config.js";
import type { JobStatus, PlatformId, UploadJob } from "../domain.js";
import { platformConfig } from "../platforms.js";
import { activeJobs, connectedAccounts, jobQueue, uploadJobs, uploads } from "../store.js";
import { publishToPlatform } from "./publishers.js";

export function tokenForPlatform(platform: PlatformId) {
    if (platform === "facebook" && config.metaFacebookPageAccessToken) {
        return config.metaFacebookPageAccessToken;
    }

    return connectedAccounts.get(platform)?.accessToken;
}

export function createUploadJob(uploadId: string, platform: PlatformId, createdAt: string) {
    const connected = connectedAccounts.has(platform);
    const job: UploadJob = {
        id: crypto.randomUUID(),
        uploadId,
        platform,
        status: connected ? "ready" : "blocked",
        message: connected
            ? "Ready to publish."
            : `Connect ${platformConfig[platform].name} before publishing this upload.`,
        createdAt,
        updatedAt: createdAt,
        attempts: 0,
        maxAttempts: 3
    };

    uploadJobs.set(job.id, job);
    return job;
}

export function enqueueJob(job: UploadJob) {
    if (job.status === "published" || job.status === "publishing" || activeJobs.has(job.id)) {
        return job;
    }

    if (!tokenForPlatform(job.platform)) {
        return updateJob(job, "blocked", `Connect ${platformConfig[job.platform].name} before publishing.`);
    }

    if (job.attempts >= job.maxAttempts && job.status === "failed") {
        return updateJob(job, "failed", `Job has reached ${job.maxAttempts} attempts. Use retry to reset it.`);
    }

    const queuedJob = updateJob(job, "queued", "Queued for background publishing.", job.externalId, job.resultUrl, {
        queuedAt: new Date().toISOString(),
        finishedAt: undefined
    });

    if (!jobQueue.includes(queuedJob.id)) {
        jobQueue.push(queuedJob.id);
    }

    processQueueSoon();
    return queuedJob;
}

export function removeQueuedJob(jobId: string) {
    const index = jobQueue.indexOf(jobId);
    if (index >= 0) {
        jobQueue.splice(index, 1);
    }
}

export function updateJob(
    job: UploadJob,
    status: JobStatus,
    message: string,
    externalId = job.externalId,
    resultUrl = job.resultUrl,
    patch: Partial<UploadJob> = {}
) {
    const updatedJob: UploadJob = {
        ...job,
        status,
        message,
        externalId,
        resultUrl,
        updatedAt: new Date().toISOString(),
        ...patch
    };

    uploadJobs.set(job.id, updatedJob);
    return updatedJob;
}

export function refreshBlockedJobs(platform: PlatformId) {
    for (const job of uploadJobs.values()) {
        if (job.platform === platform && job.status === "blocked") {
            updateJob(job, "ready", "Ready to publish.");
        }
    }
}

function processQueueSoon() {
    setTimeout(() => void processJobQueue(), 0);
}

async function processJobQueue() {
    while (activeJobs.size < config.maxConcurrentJobs && jobQueue.length > 0) {
        const jobId = jobQueue.shift();
        if (!jobId || activeJobs.has(jobId)) {
            continue;
        }

        const job = uploadJobs.get(jobId);
        if (!job || job.status !== "queued") {
            continue;
        }

        activeJobs.add(jobId);
        void publishJob(job)
            .catch((error) => {
                const currentJob = uploadJobs.get(jobId);
                if (currentJob) {
                    updateJob(
                        currentJob,
                        "failed",
                        error instanceof Error ? error.message : "Background publish failed."
                    );
                }
            })
            .finally(() => {
                activeJobs.delete(jobId);
                processQueueSoon();
            });
    }
}

async function publishJob(job: UploadJob) {
    const upload = uploads.get(job.uploadId);
    if (!upload) {
        return updateJob(job, "failed", "The source upload no longer exists.");
    }

    const token = tokenForPlatform(job.platform);
    if (!token) {
        return updateJob(job, "blocked", `Connect ${platformConfig[job.platform].name} before publishing.`);
    }

    const publishingJob = updateJob(
        job,
        "publishing",
        `Publishing to ${platformConfig[job.platform].name}...`,
        job.externalId,
        job.resultUrl,
        {
            attempts: job.attempts + 1,
            startedAt: new Date().toISOString(),
            finishedAt: undefined
        }
    );

    try {
        const result = await publishToPlatform(publishingJob.platform, upload, token);
        return updateJob(
            publishingJob,
            "published",
            result.message,
            result.externalId,
            result.resultUrl,
            { finishedAt: new Date().toISOString() }
        );
    } catch (error) {
        return updateJob(
            publishingJob,
            "failed",
            error instanceof Error
                ? error.message
                : `Publishing failed for ${platformConfig[publishingJob.platform].name}.`,
            publishingJob.externalId,
            publishingJob.resultUrl,
            { finishedAt: new Date().toISOString() }
        );
    }
}
