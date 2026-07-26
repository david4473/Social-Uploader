import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

export const config = {
    port: Number(process.env.API_PORT ?? 4000),
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v24.0",
    maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 200 * 1024 * 1024),
    maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS ?? 2),
    youtubePrivacyStatus: process.env.YOUTUBE_PRIVACY_STATUS ?? "private",
    youtubeCategoryId: process.env.YOUTUBE_CATEGORY_ID ?? "22",
    publicAssetBaseUrl: process.env.PUBLIC_ASSET_BASE_URL,
    metaFacebookPageId: process.env.META_FACEBOOK_PAGE_ID,
    metaFacebookPageAccessToken: process.env.META_FACEBOOK_PAGE_ACCESS_TOKEN,
    metaInstagramUserId: process.env.META_INSTAGRAM_USER_ID,
    uploadDir: path.resolve(currentDirectory, "..", "..", "uploads")
};

export const apiBaseUrl = process.env.API_BASE_URL ?? `http://localhost:${config.port}`;
export const webAppUrl = process.env.WEB_APP_URL ?? config.webOrigin;
export const allowedWebOrigins = new Set([
    config.webOrigin,
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]);
