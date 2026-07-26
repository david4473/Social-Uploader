import fs from "node:fs";

import type { PlatformId, VideoUpload } from "./domain.js";
import { isPlatform } from "./platforms.js";
import { uploadJobs } from "./store.js";

export function parsePlatforms(
    value: unknown
): { ok: true; platforms: PlatformId[] } | { ok: false; message: string } {
    const rawValues = Array.isArray(value) ? value : String(value ?? "").split(",");
    const platforms = rawValues.map((item) => String(item).trim()).filter(Boolean);
    const uniquePlatforms = [...new Set(platforms)];

    if (uniquePlatforms.length === 0) {
        return { ok: false, message: "Choose at least one publishing platform." };
    }

    const invalid = uniquePlatforms.filter((platform) => !isPlatform(platform));
    if (invalid.length > 0) {
        return { ok: false, message: `Unsupported platform: ${invalid.join(", ")}.` };
    }

    return { ok: true, platforms: uniquePlatforms as PlatformId[] };
}

export function parseTags(value: unknown) {
    return String(value ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 20);
}

export function normalizeText(value: unknown, maxLength: number) {
    return String(value ?? "").trim().slice(0, maxLength);
}

export function toPublicUpload(upload: VideoUpload) {
    const { path: _path, storedName: _storedName, ...publicUpload } = upload;
    return publicUpload;
}

export function jobsForUpload(uploadId: string) {
    return [...uploadJobs.values()].filter((job) => job.uploadId === uploadId);
}

export function removeFile(filePath: string) {
    fs.rm(filePath, { force: true }, () => undefined);
}
