import { config } from "./config.js";
import type { PlatformId } from "./domain.js";

export const platformConfig = {
    facebook: {
        id: "facebook",
        name: "Facebook",
        scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
        authUrl: `https://www.facebook.com/${config.graphApiVersion}/dialog/oauth`,
        tokenUrl: `https://graph.facebook.com/${config.graphApiVersion}/oauth/access_token`,
        clientIdEnv: "META_APP_ID",
        clientSecretEnv: "META_APP_SECRET",
        redirectPath: "/api/auth/meta/callback"
    },
    instagram: {
        id: "instagram",
        name: "Instagram",
        scopes: [
            "instagram_basic",
            "instagram_content_publish",
            "pages_show_list",
            "pages_read_engagement"
        ],
        authUrl: `https://www.facebook.com/${config.graphApiVersion}/dialog/oauth`,
        tokenUrl: `https://graph.facebook.com/${config.graphApiVersion}/oauth/access_token`,
        clientIdEnv: "META_APP_ID",
        clientSecretEnv: "META_APP_SECRET",
        redirectPath: "/api/auth/meta/callback"
    },
    youtube: {
        id: "youtube",
        name: "YouTube",
        scopes: ["https://www.googleapis.com/auth/youtube.upload"],
        authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        tokenUrl: "https://oauth2.googleapis.com/token",
        clientIdEnv: "GOOGLE_CLIENT_ID",
        clientSecretEnv: "GOOGLE_CLIENT_SECRET",
        redirectPath: "/api/auth/youtube/callback"
    }
} as const;

export function isPlatform(platform: unknown): platform is PlatformId {
    return platform === "facebook" || platform === "instagram" || platform === "youtube";
}
