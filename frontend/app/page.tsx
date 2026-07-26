import { UploadDashboard } from "@/components/upload-dashboard";
import Link from "next/link";

const cards = [
  {
    title: "Open the dashboard",
    description:
      "Manage connected accounts, queue uploads, and run platform jobs from a single screen.",
    href: "/dashboard",
  },
  {
    title: "Frontend server",
    description:
      "This Next.js app runs independently from the API on its own dev server.",
    href: "http://localhost:3000",
  },
  {
    title: "Backend server",
    description:
      "The Express API handles OAuth, upload intake, and publishing jobs on port 4000.",
    href: "http://localhost:4000/health",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 py-16">
      {/* <section className="grid w-full gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 backdrop-blur">
            Social Uploader
          </div>
          <div className="space-y-5">
            <h1 className="max-w-xl text-5xl font-semibold tracking-tight text-white sm:text-6xl">
              A clean Next.js frontend for your social publishing workflow.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              This project now uses a standalone web app and a standalone API so
              you can run, build, and deploy each side independently.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
              href="/dashboard"
            >
              Open dashboard
            </Link>
            <a
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              href="http://localhost:4000/health"
            >
              Check API health
            </a>
          </div>
        </div>

        <div className="grid gap-4">
          {cards.map((card) => (
            <a
              key={card.title}
              className="group rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:border-white/20 hover:bg-white/10"
              href={card.href}
            >
              <h2 className="text-xl font-semibold text-white">{card.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                {card.description}
              </p>
              <div className="mt-5 text-sm font-medium text-sky-300 transition group-hover:text-sky-200">
                Open -
              </div>
            </a>
          ))}
        </div>
      </section> */}
      <UploadDashboard />
    </main>
  );
}
