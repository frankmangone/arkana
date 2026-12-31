import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PythonPlayground } from "@/components/ui/python-playground";

const meta = {
  title: "Article/Python playground",
  component: PythonPlayground,
  args: { initialCode: 'print("Hello from Arkana")' },
} satisfies Meta<typeof PythonPlayground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
