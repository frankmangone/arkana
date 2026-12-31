import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, Maximize2 } from "lucide-react";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmbedCard } from "@/components/ui/embed/embed-card";
import { ProgressMarkers } from "@/components/ui/progress-markers";
import { SectionDivider } from "@/components/ui/section-divider";
import { Separator } from "@/components/ui/separator";
import { TagList } from "@/components/ui/tag-list";

const meta = { title: "Basics/Surfaces and marks" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cards: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Card title</CardTitle>
          <CardDescription>A bordered surface.</CardDescription>
        </CardHeader>
        <CardContent>Card content goes here.</CardContent>
        <CardFooter>
          <Button size="sm">Action</Button>
        </CardFooter>
      </Card>
      <EmbedCard
        label="Interactive"
        icon={<Box />}
        className="my-0"
        actions={
          <Button variant="ghost" size="sm" aria-label="Fullscreen">
            <Maximize2 />
          </Button>
        }
      >
        <div className="p-4 text-sm text-ink-muted">Embed body</div>
      </EmbedCard>
    </div>
  ),
};

export const BadgesAndTags: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {(["default", "secondary", "outline", "destructive"] as const).map(
          (variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          )
        )}
      </div>
      <TagList
        lang="en"
        tags={["cryptography", "blockchain", "zero-knowledge-proofs", "math"]}
      />
    </div>
  ),
};

export const AvatarsAndMarks: Story = {
  render: function AvatarsAndMarks() {
    return (
      <div className="max-w-md">
        <div className="flex items-center gap-4">
          <Avatar className="size-12">
            <AvatarImage
              src="/images/writers/frank-mangone/avatar.png"
              alt=""
            />
            <AvatarFallback>FM</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>AB</AvatarFallback>
          </Avatar>
          <ArkanaSpinner />
          <ProgressMarkers
            total={4}
            index={1}
            onSelect={() => {}}
            label="Step {n}"
          />
        </div>
        <Separator className="mt-8" />
        <SectionDivider />
      </div>
    );
  },
};
