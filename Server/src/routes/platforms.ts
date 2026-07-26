import type { Router } from "express";

import { platformConfig } from "../platforms.js";
import { connectedAccounts } from "../store.js";

export function registerPlatformRoutes(router: Router) {
    router.get("/api/platforms", (_req, res) => {
        res.json({
            platforms: Object.values(platformConfig).map((platform) => {
                const account = connectedAccounts.get(platform.id);
                return {
                    id: platform.id,
                    name: platform.name,
                    scopes: platform.scopes,
                    status: account ? "connected" : "not_connected",
                    connectedAt: account?.connectedAt,
                    expiresAt: account?.expiresAt
                };
            })
        });
    });
}
