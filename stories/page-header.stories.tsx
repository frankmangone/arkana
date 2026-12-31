import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/ui/page-header";

const meta = {
  title: "Page/Header",
  component: PageHeader,
  args: {
    lang: "en",
    title: "Reading lists",
    description: "Guided paths through a topic, one article at a time.",
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithDescription: Story = {};

export const WithEyebrow: Story = {
  args: { title: "Blog", eyebrow: "Recent posts", description: undefined },
};

export const EmptyPage: Story = {
  render: (args) => (
    <>
      <PageHeader {...args} />
      <EmptyState title="Oops!" description="Nothing to show yet." />
    </>
  ),
};
