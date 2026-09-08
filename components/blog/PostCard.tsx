import Link from "next/link";
import { Calendar } from "lucide-react";
import type { BlogPost } from "@/lib/blog";
import { formatPostDate } from "./format-date";
import { TagList } from "./TagList";

type PostCardProps = {
  post: BlogPost;
};

export function PostCard({ post }: PostCardProps) {
  return (
    <article className="rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]/70 transition-colors hover:border-[var(--line-bright)]">
      <Link href={`/blog/${post.slug}`} className="block p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-mute)]">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </div>
        <h2 className="glow-text mb-2 text-lg font-semibold text-[var(--accent)]">
          {post.title}
        </h2>
        <p className="mb-4 text-sm leading-6 text-[var(--text-dim)]">
          {post.excerpt}
        </p>
        <TagList tags={post.tags} />
      </Link>
    </article>
  );
}
