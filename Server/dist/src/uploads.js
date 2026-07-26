import fs from "node:fs";
import { isPlatform } from "./platforms.js";
import { uploadJobs } from "./store.js";
export function parsePlatforms(value) {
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
    return { ok: true, platforms: uniquePlatforms };
}
export function parseTags(value) {
    return String(value ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 20);
}
export function normalizeText(value, maxLength) {
    return String(value ?? "").trim().slice(0, maxLength);
}
export function toPublicUpload(upload) {
    const { path: _path, storedName: _storedName, ...publicUpload } = upload;
    return publicUpload;
}
export function jobsForUpload(uploadId) {
    return [...uploadJobs.values()].filter((job) => job.uploadId === uploadId);
}
export function removeFile(filePath) {
    fs.rm(filePath, { force: true }, () => undefined);
}
