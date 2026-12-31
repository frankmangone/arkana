import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, Mail, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

const variants = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const;
const sizes = ["sm", "default", "lg", "xl"] as const;

const meta = {
  title: "Basics/Button",
  component: Button,
  args: { children: "Start a reading list" },
  argTypes: {
    variant: { control: "select", options: variants },
    size: { control: "select", options: [...sizes, "icon"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-3">
          <span className="eyebrow w-28">{variant}</span>
          {sizes.map((size) => (
            <Button key={size} variant={variant} size={size}>
              Size {size}
            </Button>
          ))}
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </div>
      ))}
    </div>
  ),
};

export const WithIcons: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm">
        <Play />
        Run
      </Button>
      <Button size="lg">
        Continue
        <ArrowRight />
      </Button>
      <Button size="xl">
        <Mail />
        Subscribe
      </Button>
      <Button variant="outline" size="icon" aria-label="Email">
        <Mail />
      </Button>
    </div>
  ),
};
