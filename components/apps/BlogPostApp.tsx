import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";
import { TagList } from "@/components/blog/TagList";
import { formatPostDate } from "@/components/blog/format-date";
import { getPostBySlug } from "@/lib/blog";
import { Pixelated } from "@/components/ui/Pixelated";

export function BlogPostApp({ slug }: { slug: string }) {
  const post = getPostBySlug(slug);
  if (!post) return null;

  return (
    <>
      <Link
        href="/blog"
        className="mb-6 inline-flex items-center gap-2 text-xs text-[var(--green)] underline-offset-4 hover:underline"
      >
        <Pixelated className="h-3.5 w-3.5">
          <ArrowLeft />
        </Pixelated>
        cd ../logs
      </Link>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        {!post.published ? (
          <span className="rounded border border-[var(--green)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[var(--green)]">
            draft
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--green)]">
          <Pixelated className="h-3.5 w-3.5">
            <Calendar />
          </Pixelated>
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </span>
      </div>

      <h1 className="mb-4 text-2xl font-semibold text-[var(--green)] sm:text-3xl">
        {post.title}
      </h1>
      <div className="mb-8">
        <TagList tags={post.tags} />
      </div>
      <div className="space-y-4 text-sm leading-7 text-[var(--green)]">
        {post.content.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </>
  );
}
