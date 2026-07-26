"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type PlatformId = "instagram" | "youtube" | "facebook";
type ConnectionStatus = "connected" | "not_connected";
type JobStatus = "pending" | "blocked" | "ready" | "queued" | "publishing" | "failed" | "published" | "cancelled";

type PlatformAccount = {
  id: PlatformId;
  name: string;
  scopes: string[];
  status: ConnectionStatus;
  connectedAt?: string;
  expiresAt?: string;
};

type UploadJob = {
  id: string;
  uploadId: string;
  platform: PlatformId;
  status: JobStatus;
  message: string;
  createdAt: string;
  updatedAt: string;
  externalId?: string;
  resultUrl?: string;
};

type UploadRecord = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  caption: string;
  title: string;
  tags: string[];
  platforms: PlatformId[];
  status: string;
  createdAt: string;
  jobs: UploadJob[];
};

type UploadResponse = {
  upload: UploadRecord;
  jobs: UploadJob[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

const initialSelectedPlatforms: Record<PlatformId, boolean> = {
  instagram: true,
  youtube: true,
  facebook: true
};

export function useUploadDashboardController() {
  const [platforms, setPlatforms] = useState<PlatformAccount[]>([]);
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState(initialSelectedPlatforms);
  const [activeUpload, setActiveUpload] = useState<UploadRecord | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runningJobId, setRunningJobId] = useState<string | null>(null);

  const activePlatforms = useMemo(
    () => Object.entries(selectedPlatforms).filter(([, selected]) => selected).map(([platform]) => platform as PlatformId),
    [selectedPlatforms]
  );

  const jobCounts = useMemo(() => {
    const jobs = uploads.flatMap((upload) => upload.jobs);
    return {
      total: jobs.length,
      published: jobs.filter((job) => job.status === "published").length,
      blocked: jobs.filter((job) => job.status === "blocked").length,
      failed: jobs.filter((job) => job.status === "failed").length
    };
  }, [uploads]);

  useEffect(() => {
    void refreshDashboard();
  }, []);

  async function refreshDashboard() {
    setIsLoading(true);
    setError("");

    try {
      const [platformPayload, uploadPayload] = await Promise.all([
        fetchJson<{ platforms: PlatformAccount[] }>("GET", "/api/platforms"),
        fetchJson<{ uploads: UploadRecord[] }>("GET", "/api/uploads")
      ]);
      setPlatforms(platformPayload.platforms);
      setUploads(uploadPayload.uploads);
      setActiveUpload((current) => resolveActiveUpload(current, uploadPayload.uploads));
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Dashboard data is not available.");
    } finally {
      setIsLoading(false);
    }
  }

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!video) {
      setError("Choose a video file before creating upload jobs.");
      return;
    }

    if (activePlatforms.length === 0) {
      setError("Select at least one platform.");
      return;
    }

    const formData = new FormData();
    formData.set("video", video);
    formData.set("title", title);
    formData.set("caption", caption);
    formData.set("tags", tags);
    formData.set("platforms", activePlatforms.join(","));

    setIsSubmitting(true);

    try {
      const payload = await fetchJson<UploadResponse>("POST", "/api/uploads", formData);
      const queuedUpload = { ...payload.upload, jobs: payload.jobs };
      setUploads((current) => [queuedUpload, ...current]);
      setActiveUpload(queuedUpload);
      clearUploadForm();
      setNotice("Upload queued.");
      event.currentTarget.reset();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The upload could not be queued.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function runJob(jobId: string) {
    await handleJobMutation(jobId, "run", {
      inProgressId: jobId,
      successMessage: "Job queued for background publishing.",
      fallbackError: "The job could not be published."
    });
  }

  async function publishActiveUpload() {
    if (!activeUpload) {
      return;
    }

    setError("");
    setNotice("");
    setRunningJobId("all");

    try {
      const payload = await fetchJson<UploadResponse>("POST", `/api/uploads/${activeUpload.id}/publish`);
      const updatedUpload = { ...payload.upload, jobs: payload.jobs };
      setUploads((current) => current.map((upload) => (upload.id === updatedUpload.id ? updatedUpload : upload)));
      setActiveUpload(updatedUpload);
      setNotice("Publishing jobs queued.");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "The upload could not be published.");
    } finally {
      setRunningJobId(null);
    }
  }

  async function cancelJob(jobId: string) {
    await handleJobMutation(jobId, "cancel", {
      inProgressId: `cancel:${jobId}`,
      successMessage: "Job cancelled.",
      fallbackError: "The job could not be cancelled."
    });
  }

  async function retryJob(jobId: string) {
    await handleJobMutation(jobId, "retry", {
      inProgressId: `retry:${jobId}`,
      successMessage: "Job queued for retry.",
      fallbackError: "The job could not be retried."
    });
  }

  async function handleJobMutation(
    jobId: string,
    action: "run" | "cancel" | "retry",
    options: {
      inProgressId: string;
      successMessage: string;
      fallbackError: string;
    }
  ) {
    setError("");
    setNotice("");
    setRunningJobId(options.inProgressId);

    try {
      const payload = await fetchJson<{ job?: UploadJob; message?: string; error?: string }>(
        "POST",
        `/api/jobs/${jobId}/${action}`
      );

      if (!payload.job) {
        throw new Error(payload.message ?? payload.error ?? options.fallbackError);
      }

      replaceJob(payload.job);
      setNotice(options.successMessage);
      return payload.job;
    } catch (jobError) {
      setError(jobError instanceof Error ? jobError.message : options.fallbackError);
      return undefined;
    } finally {
      setRunningJobId(null);
    }
  }

  function replaceJob(updatedJob: UploadJob) {
    setUploads((current) =>
      current.map((upload) => {
        if (upload.id !== updatedJob.uploadId) {
          return upload;
        }

        const nextUpload = { ...upload, jobs: upload.jobs.map((job) => (job.id === updatedJob.id ? updatedJob : job)) };
        setActiveUpload((currentActive) => (currentActive?.id === nextUpload.id ? nextUpload : currentActive));
        return nextUpload;
      })
    );
  }

  function clearUploadForm() {
    setVideo(null);
    setTitle("");
    setCaption("");
    setTags("");
  }

  return {
    activePlatforms,
    activeUpload,
    cancelJob,
    caption,
    clearUploadForm,
    error,
    isLoading,
    isSubmitting,
    jobCounts,
    notice,
    platforms,
    publishActiveUpload,
    refreshDashboard,
    retryJob,
    runJob,
    runningJobId,
    selectedPlatforms,
    setActiveUpload,
    setCaption,
    setSelectedPlatforms,
    setTags,
    setTitle,
    setVideo,
    submitUpload,
    tags,
    title,
    uploads,
    video
  };
}

async function fetchJson<T>(method: "GET" | "POST", path: string, body?: BodyInit | null) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    body
  });

  const payload = (await response.json()) as T & { message?: string; error?: string };

  if (!response.ok) {
    throw new Error(payload.message ?? payload.error ?? "The request could not be completed.");
  }

  return payload;
}

function resolveActiveUpload(current: UploadRecord | null, uploads: UploadRecord[]) {
  if (!current) {
    return uploads[0] ?? null;
  }

  return uploads.find((upload) => upload.id === current.id) ?? uploads[0] ?? null;
}
