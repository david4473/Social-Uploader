import type { ConnectedAccount, OAuthState, PlatformId, UploadJob, VideoUpload } from "./domain.js";

export const oauthStates = new Map<string, OAuthState>();
export const connectedAccounts = new Map<PlatformId, ConnectedAccount>();
export const uploads = new Map<string, VideoUpload>();
export const uploadJobs = new Map<string, UploadJob>();
export const jobQueue: string[] = [];
export const activeJobs = new Set<string>();
