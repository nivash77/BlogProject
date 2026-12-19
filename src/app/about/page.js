import Link from "next/link";
import { BookOpen, PenLine, Sparkles, Users, Compass, MessageCircle } from "lucide-react";

const topics = [
  {
    title: "Practical stories",
    description: "Real experiences, lessons learned, and ideas you can use in your own work and life.",
    Icon: BookOpen,
  },
  {
    title: "Fresh perspectives",
    description: "Clear takes on trends, tools, and topics that are shaping how people create and learn.",
    Icon: Sparkles,
  },
  {
    title: "Guides & how-tos",
    description: "Step-by-step posts that break things down simply, so you can learn and apply them fast.",
    Icon: Compass,
  },
];

const values = [
  {
    title: "Written for readers",
    description: "We keep posts clear, useful, and easy to read — no noise, just value.",
    Icon: Users,
  },
  {
    title: "Built around curiosity",
    description: "We explore new ideas, ask good questions, and share what we discover along the way.",
    Icon: MessageCircle,
  },
  {
    title: "Made to inspire action",
    description: "Every post aims to leave you with something you can think about, try, or share.",
    Icon: PenLine,
  },
];

export default function About() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-16">
      {/* Hero */}
      <section className="relative pt-10 pb-10 md:pt-16 md:pb-14">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="floaty absolute -top-8 right-[10%] h-56 w-56 rounded-full bg-gradient-to-br from-orange-400/45 to-amber-300/35 blur-3xl" />
          <div className="floaty absolute top-28 left-[2%] h-40 w-40 rounded-full bg-gradient-to-br from-amber-300/45 to-orange-500/25 blur-3xl [animation-delay:1.2s]" />
        </div>

        <p className="relative inline-flex items-center gap-2 rounded-full border border-orange-200/70 bg-white/70 px-4 py-2 text-sm font-semibold text-accent shadow-sm backdrop-blur">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100">
            <BookOpen className="h-3.5 w-3.5" />
          </span>
          About this blog
        </p>

        <h1 className="relative mt-6 max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight text-ink md:text-7xl">
          A place for <span className="text-gradient">good reads</span> and better ideas.
        </h1>
        <p className="relative mt-6 max-w-2xl text-lg leading-relaxed text-stone-600">
          Welcome to our blog — a space where we share stories, insights, and practical knowledge.
          We write to inform, inspire, and spark conversations that help you grow personally and professionally.
        </p>
      </section>

      {/* What you'll find */}
      <section className="mt-2">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">What you’ll find here</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Content worth your time
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-stone-600">
            From thoughtful stories to useful guides, our blog is built for curious readers who love to learn something new.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {topics.map(({ title, description, Icon }) => (
            <article
              key={title}
              className="card3d rounded-3xl border border-white/70 bg-white/80 p-6 backdrop-blur-xl"
            >
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                style={{
                  background: "linear-gradient(145deg, #fb923c, #ea580c 60%, #c2410c)",
                  boxShadow: "0 12px 20px -10px rgba(234,88,12,0.7), inset 0 1px 0 rgba(255,255,255,0.35)",
                }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight text-ink">{title}</h3>
              <p className="mt-3 leading-relaxed text-stone-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Story + image */}
      <section className="mt-14 grid items-center gap-8 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">Our story</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Built on a love for sharing
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-stone-600">
            We started this blog because we believe good ideas deserve to be shared. What began as a small
            place to write turned into a growing collection of posts for people who enjoy learning, thinking,
            and discovering new perspectives.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-stone-600">
            Our goal is simple: publish content that feels honest, helpful, and worth coming back to. Whether
            you’re here for a quick read or a deep dive, there’s always something new to explore.
          </p>
        </div>

        <div className="md:col-span-6">
          <div
            className="card3d overflow-hidden rounded-[2rem] border border-white/70 bg-white/70 p-2 backdrop-blur"
            style={{ boxShadow: "0 30px 60px -24px rgba(28,25,23,0.35), 0 12px 24px -14px rgba(28,25,23,0.2)" }}
          >
            <img
              src="/img/aboutimg.png"
              alt="A welcoming workspace representing our blog"
              className="h-full w-full rounded-[1.5rem] object-cover aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="mt-14">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">Why readers come back</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink md:text-4xl">
            More than just posts
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {values.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="rounded-3xl border border-white/70 bg-white/70 p-6 backdrop-blur-xl shadow-[0_16px_30px_-18px_rgba(28,25,23,0.25)]"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-accent">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-ink">{title}</h3>
                  <p className="mt-2 leading-relaxed text-stone-600">{description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mt-14">
        <div
          className="glass rounded-[2rem] px-6 py-10 md:px-10 md:py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
          style={{ boxShadow: "0 24px 50px -20px rgba(28,25,23,0.28), inset 0 1px 0 rgba(255,255,255,0.9)" }}
        >
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
              Join the conversation
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-stone-600">
              Read the latest posts, share your thoughts, and be part of a community that loves great stories.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="btn-gradient inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-white transition-transform active:scale-95"
            >
              Explore posts
            </Link>
            <Link
              href="/Login"
              className="inline-flex items-center justify-center rounded-full border border-stone-300/80 bg-white/70 px-6 py-3 text-sm font-semibold text-ink transition-all hover:bg-white"
            >
              Write with us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
