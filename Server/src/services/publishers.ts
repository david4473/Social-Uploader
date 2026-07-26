import fs from "node:fs";

import { config } from "../config.js";
import type { PlatformId, PublishResult, VideoUpload } from "../domain.js";

export async function publishToPlatform(
    platform: PlatformId,
    upload: VideoUpload,
    accessToken: string
): Promise<PublishResult> {
    if (platform === "youtube") {
        return publishToYouTube(upload, accessToken);
    }

    if (platform === "facebook") {
        return publishToFacebook(upload, accessToken);
    }

    return publishToInstagram(upload, accessToken);
}

async function publishToYouTube(upload: VideoUpload, accessToken: string): Promise<PublishResult> {
    const metadata = {
        snippet: {
            title: upload.title || upload.originalName,
            description: upload.caption,
            tags: upload.tags,
            categoryId: config.youtubeCategoryId
        },
        status: {
            privacyStatus: config.youtubePrivacyStatus,
            selfDeclaredMadeForKids: false
        }
    };

    const startResponse = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json; charset=UTF-8",
                "X-Upload-Content-Type": upload.mimeType,
                "X-Upload-Content-Length": String(upload.size)
            },
            body: JSON.stringify(metadata)
        }
    );

    if (!startResponse.ok) {
        throw new Error(await responseError("YouTube upload session failed", startResponse));
    }

    const uploadUrl = startResponse.headers.get("location");
    if (!uploadUrl) {
        throw new Error("YouTube did not return a resumable upload URL.");
    }

    const videoBytes = await fs.promises.readFile(upload.path);
    const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
            "Content-Type": upload.mimeType,
            "Content-Length": String(upload.size)
        },
        body: videoBytes
    });

    if (!uploadResponse.ok) {
        throw new Error(await responseError("YouTube video upload failed", uploadResponse));
    }

    const payload = (await uploadResponse.json()) as { id?: string };
    return {
        externalId: payload.id,
        resultUrl: payload.id ? `https://www.youtube.com/watch?v=${payload.id}` : undefined,
        message: payload.id ? `Published to YouTube as video ${payload.id}.` : "Published to YouTube."
    };
}

async function publishToFacebook(upload: VideoUpload, accessToken: string): Promise<PublishResult> {
    if (!config.metaFacebookPageId) {
        throw new Error("Set META_FACEBOOK_PAGE_ID before publishing Facebook videos.");
    }

    const videoBytes = await fs.promises.readFile(upload.path);
    const formData = new FormData();
    formData.set("description", upload.caption || upload.title || upload.originalName);
    formData.set("access_token", config.metaFacebookPageAccessToken ?? accessToken);
    formData.set("source", new Blob([videoBytes], { type: upload.mimeType }), upload.originalName);

    const response = await fetch(
        `https://graph.facebook.com/${config.graphApiVersion}/${config.metaFacebookPageId}/videos`,
        { method: "POST", body: formData }
    );

    if (!response.ok) {
        throw new Error(await responseError("Facebook video publish failed", response));
    }

    const payload = (await response.json()) as { id?: string };
    return {
        externalId: payload.id,
        resultUrl: payload.id ? `https://www.facebook.com/${payload.id}` : undefined,
        message: payload.id ? `Published to Facebook as video ${payload.id}.` : "Published to Facebook."
    };
}

async function publishToInstagram(upload: VideoUpload, accessToken: string): Promise<PublishResult> {
    if (!config.metaInstagramUserId) {
        throw new Error("Set META_INSTAGRAM_USER_ID before publishing Instagram Reels.");
    }

    if (!config.publicAssetBaseUrl) {
        throw new Error(
            "Set PUBLIC_ASSET_BASE_URL to a public URL for apps/api/uploads before Instagram can fetch the Reel video."
        );
    }

    const videoUrl =
        `${config.publicAssetBaseUrl.replace(/\/$/, "")}/${encodeURIComponent(upload.storedName)}`;
    const mediaResponse = await fetch(
        `https://graph.facebook.com/${config.graphApiVersion}/${config.metaInstagramUserId}/media`,
        {
            method: "POST",
            body: new URLSearchParams({
                media_type: "REELS",
                video_url: videoUrl,
                caption: upload.caption,
                access_token: accessToken
            })
        }
    );

    if (!mediaResponse.ok) {
        throw new Error(await responseError("Instagram media container creation failed", mediaResponse));
    }

    const mediaPayload = (await mediaResponse.json()) as { id?: string };
    if (!mediaPayload.id) {
        throw new Error("Instagram did not return a media container id.");
    }

    const publishResponse = await fetch(
        `https://graph.facebook.com/${config.graphApiVersion}/${config.metaInstagramUserId}/media_publish`,
        {
            method: "POST",
            body: new URLSearchParams({
                creation_id: mediaPayload.id,
                access_token: accessToken
            })
        }
    );

    if (!publishResponse.ok) {
        throw new Error(await responseError("Instagram media publish failed", publishResponse));
    }

    const publishPayload = (await publishResponse.json()) as { id?: string };
    return {
        externalId: publishPayload.id,
        resultUrl: publishPayload.id
            ? `https://www.instagram.com/reel/${publishPayload.id}`
            : undefined,
        message: publishPayload.id
            ? `Published to Instagram as media ${publishPayload.id}.`
            : "Published to Instagram."
    };
}

async function responseError(prefix: string, response: Response) {
    return `${prefix}: ${response.status} ${await response.text()}`;
}
