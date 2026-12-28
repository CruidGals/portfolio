import Link from "next/link";
import { Calendar } from "lucide-react";
import type { BlogPost } from "@/lib/blog";
import { formatPostDate } from "./format-date";
import { TagList } from "./TagList";
import { Pixelated } from "@/components/ui/Pixelated";

type PostCardProps = {
  post: BlogPost;
};

export function PostCard({ post }: PostCardProps) {
  return (
    <article className="rounded-lg border border-[var(--green)] bg-[var(--black)] hover:outline hover:outline-1 hover:outline-[var(--green)]">
      <Link href={`/blog/${post.slug}`} className="block p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[var(--green)]">
          <Pixelated className="h-3.5 w-3.5">
            <Calendar />
          </Pixelated>
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </div>
        <h2 className="mb-2 text-lg font-semibold text-[var(--green)]">
          {post.title}
        </h2>
        <p className="mb-4 text-sm leading-6 text-[var(--green)]">
          {post.excerpt}
        </p>
        <TagList tags={post.tags} />
      </Link>
    </article>
  );
}
