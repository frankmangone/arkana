import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search } from "lucide-react";
import { Input, searchInputClassName } from "@/components/ui/input";

const meta = {
  title: "Basics/Input",
  component: Input,
  args: { placeholder: "you@example.com" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };

export const SearchField: Story = {
  render: () => (
    <div className="relative max-w-md">
      <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
      <input
        type="search"
        placeholder="Search articles..."
        className={searchInputClassName}
      />
    </div>
  ),
};
