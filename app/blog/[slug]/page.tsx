import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import { TagList } from "@/components/blog/TagList";
import { formatPostDate } from "@/components/blog/format-date";
import { PageShell } from "@/components/layout/PageShell";
import { blogPosts, getPostBySlug } from "@/lib/blog";

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return { title: "log not found" };
  }

  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return (
    <PageShell
      path={`~/blog/${post.slug}`}
      title={post.published ? "log" : "draft"}
    >
      <Link
        href="/blog"
        className="mb-6 inline-flex items-center gap-2 text-xs text-[var(--text-mute)] transition-colors hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        cd ../logs
      </Link>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        {!post.published ? (
          <span className="rounded border border-[var(--danger)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[var(--danger)]">
            draft
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-mute)]">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </span>
      </div>

      <h1 className="glow-text mb-4 text-2xl font-semibold text-[var(--accent)] sm:text-3xl">
        {post.title}
      </h1>

      <div className="mb-8">
        <TagList tags={post.tags} />
      </div>

      <div className="space-y-4 text-sm leading-7 text-[var(--text-dim)]">
        {post.content.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </PageShell>
  );
}
