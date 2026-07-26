import type { Request, Response, Router } from "express";

import { webAppUrl } from "../config.js";
import type { PlatformId } from "../domain.js";
import { isPlatform, platformConfig } from "../platforms.js";
import { refreshBlockedJobs } from "../services/jobs.js";
import {
    consumeState,
    createState,
    exchangeCodeForToken,
    expiresAtFrom,
    readStatePlatform,
    redirectUriFor
} from "../services/oauth.js";
import { connectedAccounts } from "../store.js";

export function registerAuthRoutes(router: Router) {
    router.get("/api/auth/:platform/start", (req, res) => {
        const platform = readPlatform(req, res);
        if (!platform) {
            return;
        }

        const config = platformConfig[platform];
        const clientId = process.env[config.clientIdEnv];
        if (!clientId) {
            res.status(500).json({
                error: "missing_oauth_client_id",
                message: `Set ${config.clientIdEnv} in your API environment before connecting ${config.name}.`
            });
            return;
        }

        const authUrl = new URL(config.authUrl);
        authUrl.searchParams.set("client_id", clientId);
        authUrl.searchParams.set("redirect_uri", redirectUriFor(platform));
        authUrl.searchParams.set("response_type", "code");
        authUrl.searchParams.set("scope", config.scopes.join(" "));
        authUrl.searchParams.set("state", createState(platform));

        if (platform === "youtube") {
            authUrl.searchParams.set("access_type", "offline");
            authUrl.searchParams.set("include_granted_scopes", "true");
            authUrl.searchParams.set("prompt", "consent");
        }

        res.redirect(authUrl.toString());
    });

    router.get("/api/auth/youtube/callback", async (req, res) => {
        await handleOAuthCallback("youtube", req, res);
    });

    router.get("/api/auth/meta/callback", async (req, res) => {
        const platform = readStatePlatform(req.query.state);
        if (platform !== "facebook" && platform !== "instagram") {
            res.redirect(`${webAppUrl}/?connected=unknown&error=invalid_state`);
            return;
        }

        await handleOAuthCallback(platform, req, res);
    });
}

async function handleOAuthCallback(platform: PlatformId, req: Request, res: Response) {
    const code = String(req.query.code ?? "");
    const state = String(req.query.state ?? "");
    const error = String(req.query.error ?? "");

    if (error) {
        res.redirect(`${webAppUrl}/?connected=${platform}&error=${encodeURIComponent(error)}`);
        return;
    }

    if (!code || !consumeState(platform, state)) {
        res.redirect(`${webAppUrl}/?connected=${platform}&error=invalid_oauth_response`);
        return;
    }

    const config = platformConfig[platform];
    const clientId = process.env[config.clientIdEnv];
    const clientSecret = process.env[config.clientSecretEnv];
    if (!clientId || !clientSecret) {
        res.redirect(`${webAppUrl}/?connected=${platform}&error=missing_oauth_credentials`);
        return;
    }

    try {
        const token = await exchangeCodeForToken(platform, code, clientId, clientSecret);
        connectedAccounts.set(platform, {
            platform,
            connectedAt: new Date().toISOString(),
            expiresAt: expiresAtFrom(token.expires_in),
            scope: token.scope,
            tokenType: token.token_type,
            accessToken: token.access_token,
            refreshToken: token.refresh_token
        });
        refreshBlockedJobs(platform);
        res.redirect(`${webAppUrl}/?connected=${platform}&status=success`);
    } catch (error) {
        console.error(error);
        res.redirect(`${webAppUrl}/?connected=${platform}&error=token_exchange_failed`);
    }
}

function readPlatform(req: Request, res: Response) {
    const platform = req.params.platform;
    if (!isPlatform(platform)) {
        res.status(404).json({ error: "unknown_platform" });
        return undefined;
    }

    return platform;
}
