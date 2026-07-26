import crypto from "node:crypto";
import { apiBaseUrl } from "../config.js";
import { isPlatform, platformConfig } from "../platforms.js";
import { oauthStates } from "../store.js";
export function createState(platform) {
    const nonce = crypto.randomBytes(24).toString("hex");
    const state = `${platform}.${nonce}`;
    oauthStates.set(state, { platform, nonce, createdAt: Date.now() });
    return state;
}
export function consumeState(platform, state) {
    const stored = oauthStates.get(state);
    oauthStates.delete(state);
    return Boolean(stored &&
        stored.platform === platform &&
        Date.now() - stored.createdAt <= 10 * 60 * 1000);
}
export function readStatePlatform(state) {
    if (typeof state !== "string") {
        return undefined;
    }
    const [platform] = state.split(".");
    return isPlatform(platform) ? platform : undefined;
}
export function redirectUriFor(platform) {
    return `${apiBaseUrl}${platformConfig[platform].redirectPath}`;
}
export function expiresAtFrom(expiresInSeconds) {
    return expiresInSeconds
        ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
        : undefined;
}
export async function exchangeCodeForToken(platform, code, clientId, clientSecret) {
    const config = platformConfig[platform];
    const body = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUriFor(platform)
    });
    if (platform === "youtube") {
        body.set("grant_type", "authorization_code");
    }
    const response = await fetch(config.tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    });
    if (!response.ok) {
        throw new Error(`Token exchange failed for ${platform}: ${await response.text()}`);
    }
    return response.json();
}
