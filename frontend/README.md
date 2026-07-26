This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

The Next.js frontend runs on `http://localhost:3000` and the API runs on `http://localhost:4000`.

## Project structure

- `apps/web` is the standalone Next.js frontend.
- `apps/api` is the standalone Express backend.
- The dashboard is available at `http://localhost:3000/dashboard`.

## OAuth setup

Create `apps/api/.env` from `apps/api/.env.example`, then fill in the platform credentials.

Google/YouTube OAuth redirect URI:

```text
http://localhost:4000/api/auth/youtube/callback
```

Meta/Facebook/Instagram OAuth redirect URI:

```text
http://localhost:4000/api/auth/meta/callback
```

YouTube publishing uses the `https://www.googleapis.com/auth/youtube.upload` scope. Facebook and Instagram connections use Meta Graph API permissions for page access and Instagram content publishing. Production use may require app review and eligible Facebook Pages or Instagram professional accounts.

## Upload pipeline

The local API accepts multipart uploads at `POST /api/uploads` with these fields:

- `video`: MP4, MOV, or WebM file, up to `MAX_UPLOAD_BYTES`.
- `title`: optional title, capped at 100 characters.
- `caption`: optional caption, capped at 2,200 characters.
- `tags`: comma-separated tags.
- `platforms`: comma-separated list of `instagram`, `youtube`, and/or `facebook`.

Uploaded files are stored in `apps/api/uploads`. Upload metadata and platform jobs are currently in memory, so they reset when the API restarts.

## Publishing jobs

The API exposes `POST /api/jobs/:jobId/run` for one platform job and `POST /api/uploads/:uploadId/publish` for all jobs on an upload.

YouTube uploads use a resumable `videos.insert` request with `YOUTUBE_PRIVACY_STATUS` and `YOUTUBE_CATEGORY_ID`.

Facebook publishing requires `META_FACEBOOK_PAGE_ID` and either a connected token with page publishing rights or `META_FACEBOOK_PAGE_ACCESS_TOKEN`.

Instagram Reels publishing requires `META_INSTAGRAM_USER_ID` and `PUBLIC_ASSET_BASE_URL`, because the Instagram Graph API fetches the video from a public URL rather than accepting the local file directly.
