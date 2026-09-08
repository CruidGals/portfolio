import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLogs } from "@/components/blog/EmptyLogs";
import { PostCard } from "@/components/blog/PostCard";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getPublishedPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "logs",
  description: "Field notes from Kyle Chiem on systems, RL, and late-night builds.",
};

export default function BlogPage() {
  const posts = getPublishedPosts();

  return (
    <PageShell path="~/blog" title="logs">
      <p className="mb-2 text-sm text-[var(--text-dim)]">
        <span className="text-[var(--accent)]">$</span> ls logs/
        <span className="blink">_</span>
      </p>
      <h1 className="glow-text mb-2 text-2xl font-semibold text-[var(--accent)]">
        logs
      </h1>
      <p className="mb-10 max-w-2xl text-sm leading-6 text-[var(--text-dim)]">
        write-ups on systems, reinforcement learning, and the things I build after
        midnight. the route is live; content lands when I set{" "}
        <code className="text-[var(--accent)]">published: true</code>.
      </p>

      {posts.length > 0 ? (
        <section>
          <SectionHeader>published</SectionHeader>
          <div className="grid gap-4">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      ) : (
        <section>
          <SectionHeader>status</SectionHeader>
          <EmptyLogs />
          <p className="mt-6 max-w-2xl text-sm leading-6 text-[var(--text-dim)]">
            the blog is wired end-to-end: add an object to{" "}
            <code className="text-[var(--accent)]">blogPosts</code> in{" "}
            <code className="text-[var(--accent)]">lib/blog.ts</code>, flip{" "}
            <code className="text-[var(--accent)]">published</code>, and it shows
            up here. unpublished stubs still resolve at{" "}
            <code className="text-[var(--accent)]">/blog/[slug]</code> with a
            draft badge — try{" "}
            <Link
              href="/blog/hello-world"
              className="text-[var(--accent)] underline-offset-4 hover:underline"
            >
              /blog/hello-world
            </Link>{" "}
            to poke the renderer.
          </p>
        </section>
      )}
    </PageShell>
  );
}
