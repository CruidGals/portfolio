import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLogs } from "@/components/blog/EmptyLogs";
import { PostCard } from "@/components/blog/PostCard";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getPublishedPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "logs",
  description: "Field notes from Kyle Chiem on systems, ML, and late-night builds.",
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
      <p className="mb-5 max-w-2xl text-sm leading-6 text-[var(--text-dim)]">
        write-ups on systems, ML, and cool things I build in my free time.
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
        </section>
      )}
    </PageShell>
  );
}
