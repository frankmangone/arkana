import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PostCard } from "@/components/ui/post-card";
import { WriterCard } from "@/features/writers/list/components/writer-card";

const meta = { title: "Page/Cards" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Post: Story = {
  render: () => (
    <div className="max-w-sm">
      <PostCard
        lang="en"
        post={{
          slug: "cryptography-101/where-to-start",
          title: "Cryptography 101: Where to Start",
          date: "2026-01-15",
          description:
            "The ideas everything else is built on, from groups to signatures.",
          author: { name: "Frank Mangone", slug: "frank-mangone" },
          tags: ["cryptography", "math"],
          readingTime: "9 min",
        }}
      />
    </div>
  ),
};

export const Writer: Story = {
  render: () => (
    <div className="max-w-xl">
      <WriterCard
        lang="en"
        writer={{
          slug: "frank-mangone",
          name: "Frank Mangone",
          imageUrl: "/images/writers/frank-mangone/full-size.png",
          avatarUrl: "/images/writers/frank-mangone/avatar.png",
          bio: { en: "Creator of Arkana." },
          social: {
            github: "https://github.com",
            medium: "https://medium.com",
          },
        }}
      />
    </div>
  ),
};
