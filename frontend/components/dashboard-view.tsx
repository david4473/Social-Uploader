"use client";

import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileVideo,
  Loader2,
  Play,
  PlugZap,
  RefreshCw,
  Send,
  ShieldAlert
} from "lucide-react";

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

const platformMeta: Record<PlatformId, { label: string; accent: string; dot: string }> = {
  instagram: { label: "Instagram", accent: "border-pink-400/40 text-pink-100", dot: "bg-pink-400" },
  youtube: { label: "YouTube", accent: "border-red-400/40 text-red-100", dot: "bg-red-400" },
  facebook: { label: "Facebook", accent: "border-blue-400/40 text-blue-100", dot: "bg-blue-400" }
};

const initialSelectedPlatforms: Record<PlatformId, boolean> = {
  instagram: true,
  youtube: true,
  facebook: true
};

type DashboardController = {
  activePlatforms: PlatformId[];
  activeUpload: UploadRecord | null;
  cancelJob: (jobId: string) => Promise<void>;
  caption: string;
  error: string;
  isLoading: boolean;
  isSubmitting: boolean;
  jobCounts: { total: number; published: number; blocked: number; failed: number };
  notice: string;
  platforms: PlatformAccount[];
  publishActiveUpload: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  retryJob: (jobId: string) => Promise<void>;
  runJob: (jobId: string) => Promise<void>;
  runningJobId: string | null;
  selectedPlatforms: Record<PlatformId, boolean>;
  setActiveUpload: (upload: UploadRecord | null) => void;
  setCaption: (value: string) => void;
  setSelectedPlatforms: Dispatch<SetStateAction<Record<PlatformId, boolean>>>;
  setTags: (value: string) => void;
  setTitle: (value: string) => void;
  setVideo: (value: File | null) => void;
  submitUpload: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  tags: string;
  title: string;
  uploads: UploadRecord[];
  video: File | null;
};

export function UploadDashboardView(props: DashboardController) {
  return <DashboardShell {...props} />;
}

function DashboardShell(props: DashboardController) {
  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-400">Social Uploader</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal sm:text-4xl">Publishing Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex h-10 items-center gap-2 rounded-md border border-white/15 px-3 text-sm font-medium text-neutral-100 transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={props.isLoading}
              onClick={props.refreshDashboard}
              type="button"
            >
              <RefreshCw className={`h-4 w-4 ${props.isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <a
              className="inline-flex h-10 items-center gap-2 rounded-md border border-white/15 px-3 text-sm font-medium text-neutral-100 transition hover:border-white/30 hover:bg-white/10"
              href="http://localhost:4000/health"
            >
              <PlugZap className="h-4 w-4" />
              API
            </a>
          </div>
        </header>

        <section className="grid gap-3 py-5 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Channels" value={`${props.platforms.filter((platform) => platform.status === "connected").length}/${props.platforms.length || 3}`} />
          <Metric label="Uploads" value={String(props.uploads.length)} />
          <Metric label="Published" value={String(props.jobCounts.published)} />
          <Metric label="Needs attention" value={String(props.jobCounts.blocked + props.jobCounts.failed)} tone="warning" />
        </section>

        {(props.error || props.notice) ? (
          <section className="mb-5 grid gap-2">
            {props.error ? <StatusBanner tone="error" message={props.error} /> : null}
            {props.notice ? <StatusBanner tone="success" message={props.notice} /> : null}
          </section>
        ) : null}

        <div className="grid flex-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)_380px]">
          <aside className="space-y-4">
            <Panel title="Channels">
              <div className="space-y-3">
                {platformRows(props.platforms).map((platform) => (
                  <div className="rounded-md border border-white/10 bg-neutral-950 p-3" key={platform.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${platformMeta[platform.id].dot}`} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{platform.name}</p>
                          <p className="text-xs capitalize text-neutral-400">{platform.status.replace("_", " ")}</p>
                        </div>
                      </div>
                      {platform.status === "connected" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      ) : (
                        <ShieldAlert className="h-4 w-4 text-amber-300" />
                      )}
                    </div>
                    <a
                      className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-white px-3 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
                      href={`http://localhost:4000/api/auth/${platform.id}/start`}
                    >
                      <PlugZap className="h-3.5 w-3.5" />
                      Connect
                    </a>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Queue">
              <div className="space-y-2">
                {props.uploads.length > 0 ? (
                  props.uploads.map((upload) => (
                    <button
                      className={`w-full rounded-md border px-3 py-3 text-left transition ${props.activeUpload?.id === upload.id ? "border-white/30 bg-white/10" : "border-white/10 bg-neutral-950 hover:bg-white/[0.06]"}`}
                      key={upload.id}
                      onClick={() => props.setActiveUpload(upload)}
                      type="button"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-medium text-white">{upload.title || upload.originalName}</span>
                        <span className="text-xs text-neutral-500">{upload.jobs.length}</span>
                      </div>
                      <p className="mt-1 truncate text-xs text-neutral-400">{formatBytes(upload.size)} · {formatDate(upload.createdAt)}</p>
                    </button>
                  ))
                ) : (
                  <p className="rounded-md border border-white/10 bg-neutral-950 p-3 text-sm text-neutral-400">No uploads queued.</p>
                )}
              </div>
            </Panel>
          </aside>

          <section className="space-y-4">
            <Panel title="Create Upload" icon={<CloudUpload className="h-5 w-5" />}>
              <form className="grid gap-4" onSubmit={props.submitUpload}>
                <label className="block">
                  <span className="text-sm font-medium text-neutral-200">Video file</span>
                  <input
                    accept="video/mp4,video/quicktime,video/webm"
                    className="mt-2 block w-full rounded-md border border-white/10 bg-neutral-950 px-3 py-3 text-sm text-neutral-200 file:mr-4 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-semibold file:text-neutral-950"
                    onChange={(event) => props.setVideo(event.target.files?.[0] ?? null)}
                    type="file"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-neutral-200">Title</span>
                    <input
                      className="mt-2 h-11 w-full rounded-md border border-white/10 bg-neutral-950 px-3 text-sm text-white outline-none transition focus:border-white/30"
                      maxLength={100}
                      onChange={(event) => props.setTitle(event.target.value)}
                      placeholder="Launch clip"
                      value={props.title}
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-neutral-200">Tags</span>
                    <input
                      className="mt-2 h-11 w-full rounded-md border border-white/10 bg-neutral-950 px-3 text-sm text-white outline-none transition focus:border-white/30"
                      onChange={(event) => props.setTags(event.target.value)}
                      placeholder="shorts, reels, launch"
                      value={props.tags}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-sm font-medium text-neutral-200">Caption</span>
                  <textarea
                    className="mt-2 min-h-28 w-full resize-y rounded-md border border-white/10 bg-neutral-950 px-3 py-3 text-sm leading-6 text-white outline-none transition focus:border-white/30"
                    maxLength={2200}
                    onChange={(event) => props.setCaption(event.target.value)}
                    placeholder="Caption for the selected platforms"
                    value={props.caption}
                  />
                </label>

                <fieldset>
                  <legend className="text-sm font-medium text-neutral-200">Destinations</legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {(Object.keys(initialSelectedPlatforms) as PlatformId[]).map((platform) => (
                      <label
                        className={`flex items-center gap-3 rounded-md border bg-neutral-950 px-3 py-3 text-sm ${platformMeta[platform].accent}`}
                        key={platform}
                      >
                        <input
                          checked={props.selectedPlatforms[platform]}
                          className="h-4 w-4 accent-white"
                          onChange={(event) =>
                            props.setSelectedPlatforms((current) => ({
                              ...current,
                              [platform]: event.target.checked
                            }))
                          }
                          type="checkbox"
                        />
                        {platformMeta[platform].label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <button
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={props.isSubmitting}
                  type="submit"
                >
                  {props.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {props.isSubmitting ? "Queuing" : "Queue Upload"}
                </button>
              </form>
            </Panel>
          </section>

          <aside>
            <Panel title="Selected Upload" icon={<FileVideo className="h-5 w-5" />}>
              {props.activeUpload ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold text-white">{props.activeUpload.title || props.activeUpload.originalName}</h2>
                    <p className="mt-1 text-sm text-neutral-400">{formatBytes(props.activeUpload.size)} · {formatDate(props.activeUpload.createdAt)}</p>
                    {props.activeUpload.caption ? <p className="mt-3 text-sm leading-6 text-neutral-300">{props.activeUpload.caption}</p> : null}
                  </div>

                  <button
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={props.runningJobId !== null || props.activeUpload.jobs.length === 0}
                    onClick={props.publishActiveUpload}
                    type="button"
                  >
                    {props.runningJobId === "all" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    {props.runningJobId === "all" ? "Publishing" : "Publish All"}
                  </button>

                  <div className="space-y-3">
                    {props.activeUpload.jobs.map((job) => (
                      <article className="rounded-md border border-white/10 bg-neutral-950 p-3" key={job.id}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium capitalize text-white">{platformMeta[job.platform].label}</span>
                          <JobPill status={job.status} />
                        </div>
                        <p className="mt-2 text-sm leading-5 text-neutral-400">{job.message}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            className="inline-flex h-9 items-center gap-2 rounded-md border border-white/15 px-3 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={props.runningJobId !== null || job.status === "published" || job.status === "queued" || job.status === "publishing"}
                            onClick={() => props.runJob(job.id)}
                            type="button"
                          >
                            {props.runningJobId === job.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                            {props.runningJobId === job.id ? "Queueing" : "Queue"}
                          </button>
                          {(job.status === "queued" || job.status === "ready" || job.status === "blocked") ? (
                            <button
                              className="inline-flex h-9 items-center gap-2 rounded-md border border-amber-300/30 px-3 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={props.runningJobId !== null || job.status === "publishing"}
                              onClick={() => props.cancelJob(job.id)}
                              type="button"
                            >
                              {props.runningJobId === `cancel:${job.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                              Cancel
                            </button>
                          ) : null}
                          {(job.status === "failed" || job.status === "cancelled" || job.status === "blocked") ? (
                            <button
                              className="inline-flex h-9 items-center gap-2 rounded-md border border-sky-300/30 px-3 text-xs font-semibold text-sky-100 transition hover:bg-sky-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={props.runningJobId !== null}
                              onClick={() => props.retryJob(job.id)}
                              type="button"
                            >
                              {props.runningJobId === `retry:${job.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                              Retry
                            </button>
                          ) : null}
                          {job.resultUrl ? (
                            <a className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-300/30 px-3 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-400/10" href={job.resultUrl} rel="noreferrer" target="_blank">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open
                            </a>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-md border border-white/10 bg-neutral-950 p-3 text-sm text-neutral-400">No upload selected.</p>
              )}
            </Panel>
          </aside>
        </div>
      </section>
    </main>
  );
}

function Panel({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-white/10 bg-neutral-900 p-4 shadow-2xl shadow-black/20">
      <div className="mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
        {icon ? <span className="text-neutral-300">{icon}</span> : null}
        <h2 className="text-base font-semibold text-white">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "warning" }) {
  return (
    <div className="rounded-lg border border-white/10 bg-neutral-900 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone === "warning" ? "text-amber-200" : "text-white"}`}>{value}</p>
    </div>
  );
}

function StatusBanner({ tone, message }: { tone: "error" | "success"; message: string }) {
  const isError = tone === "error";
  return (
    <div className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${isError ? "border-red-400/30 bg-red-500/10 text-red-100" : "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"}`}>
      {isError ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

function JobPill({ status }: { status: JobStatus }) {
  const style = {
    published: "bg-emerald-400/15 text-emerald-100",
    failed: "bg-red-400/15 text-red-100",
    blocked: "bg-amber-400/15 text-amber-100",
    publishing: "bg-sky-400/15 text-sky-100",
    ready: "bg-white/10 text-neutral-200",
    pending: "bg-white/10 text-neutral-200"
  }[status];

  return <span className={`rounded px-2 py-1 text-xs uppercase tracking-wide ${style}`}>{status}</span>;
}

function platformRows(platforms: PlatformAccount[]) {
  if (platforms.length > 0) {
    return platforms;
  }

  return (Object.keys(initialSelectedPlatforms) as PlatformId[]).map((id) => ({
    id,
    name: platformMeta[id].label,
    scopes: [],
    status: "not_connected" as ConnectionStatus
  }));
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
