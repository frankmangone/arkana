import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PostCard } from "@/components/ui/post-card";
import { SubscribeCard } from "@/components/ui/subscribe-card";
import enDictionary from "@/lib/dictionaries/en.json";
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

// A form that never calls the API.
const IDLE_FORM = {
  view: "form" as const,
  email: "",
  setEmail: () => {},
  isGuestSubmitting: false,
  isAuthenticatedSubmitting: false,
  handleGuestSubmit: async (event: { preventDefault: () => void }) =>
    event.preventDefault(),
  handleAuthenticatedSubscribe: async () => {},
};

export const Subscribe: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {(["split", "stacked"] as const).map((layout) => (
        <SubscribeCard
          key={layout}
          layout={layout}
          copy={enDictionary.subscribe.modal}
          form={IDLE_FORM}
          isLoggedIn={false}
          className={
            layout === "stacked"
              ? "max-w-lg rounded-md border border-rule"
              : "rounded-md border border-rule"
          }
        />
      ))}
    </div>
  ),
};
