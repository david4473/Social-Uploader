export type PlatformId = "facebook" | "instagram" | "youtube";
export type UploadStatus = "uploaded" | "queued" | "validating" | "rejected";
export type JobStatus =
    | "pending"
    | "blocked"
    | "ready"
    | "queued"
    | "publishing"
    | "failed"
    | "published"
    | "cancelled";

export type ConnectedAccount = {
    platform: PlatformId;
    connectedAt: string;
    expiresAt?: string;
    scope?: string;
    tokenType?: string;
    accessToken: string;
    refreshToken?: string;
};

export type OAuthState = {
    platform: PlatformId;
    nonce: string;
    createdAt: number;
};

export type VideoUpload = {
    id: string;
    originalName: string;
    storedName: string;
    path: string;
    mimeType: string;
    size: number;
    caption: string;
    title: string;
    tags: string[];
    platforms: PlatformId[];
    status: UploadStatus;
    createdAt: string;
};

export type UploadJob = {
    id: string;
    uploadId: string;
    platform: PlatformId;
    status: JobStatus;
    message: string;
    createdAt: string;
    updatedAt: string;
    externalId?: string;
    resultUrl?: string;
    attempts: number;
    maxAttempts: number;
    queuedAt?: string;
    startedAt?: string;
    finishedAt?: string;
};

export type PublishResult = {
    externalId?: string;
    resultUrl?: string;
    message: string;
};
