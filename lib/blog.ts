export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
  published: boolean;
  content: string[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "hello-world",
    title: "boot sequence complete",
    date: "2026-09-08",
    excerpt:
      "A placeholder log for future write-ups on systems, RL, and the things I build after midnight.",
    tags: ["meta", "log"],
    published: false,
    content: [
      "This post is a stub so the blog route is ready. Drop a new object into lib/blog.ts, set published: true, and it will show up in the index.",
      "Planned topics: cache invalidation at intern-scale, training humanoids in Isaac Lab, and why writing an ML library from scratch is still worth it.",
    ],
  },
];

export function getPublishedPosts() {
  return blogPosts
    .filter((post) => post.published)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}
