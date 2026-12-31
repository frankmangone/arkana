import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  ArkanaPattern,
  type ArkanaElements,
} from "@/components/ui/arkana-pattern";

const ALL_LIT: ArkanaElements = {
  left: true,
  right: true,
  top: true,
  bottom: true,
  top_left_ray: true,
  top_right_ray: true,
  bottom_left_ray: true,
  bottom_right_ray: true,
  top_left_left_side: true,
  top_top_left_side: true,
  top_top_right_side: true,
  top_right_right_side: true,
  bottom_right_right_side: true,
  bottom_bottom_right_side: true,
  bottom_bottom_left_side: true,
  bottom_left_left_side: true,
  central_diagonal_1: true,
  central_diagonal_2: true,
};

type Args = ArkanaElements & { canvasSize: number; lineWidth: number };

// One checkbox per flag in the Controls panel, plus size and stroke width.
const meta: Meta<Args> = {
  title: "Basics/Arkana symbol",
  argTypes: {
    ...Object.fromEntries(
      Object.keys(ALL_LIT).map((flag) => [flag, { control: "boolean" }])
    ),
    canvasSize: { control: { type: "range", min: 24, max: 240, step: 8 } },
    lineWidth: { control: { type: "range", min: 1, max: 12, step: 0.5 } },
  },
  args: { ...ALL_LIT, canvasSize: 160, lineWidth: 4 },
  render: ({ canvasSize, lineWidth, ...elements }) => (
    <ArkanaPattern
      // Resizing wipes a canvas, so remount to redraw it.
      key={canvasSize}
      elements={elements}
      canvasSize={canvasSize}
      lineWidth={lineWidth}
      lineColor="hsl(260, 80%, 68%)"
      backgroundColor="transparent"
    />
  ),
};

export default meta;
type Story = StoryObj<Args>;

export const AllLines: Story = {};

export const FilledCentre: Story = {
  args: { central_diagonal_1: false, central_diagonal_2: false },
};
