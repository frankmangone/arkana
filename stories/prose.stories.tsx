import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BigQuote } from "@/components/ui/big-quote";
import { Blockquote } from "@/components/ui/blockquote";
import { Link } from "@/components/ui/link";
import { ListElement, OrderedList, UnorderedList } from "@/components/ui/lists";
import { Paragraph } from "@/components/ui/paragraph";

const meta = { title: "Article/Prose" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {
  render: () => (
    <div className="max-w-2xl">
      <Paragraph>
        Body text with <strong>bold</strong> words, an{" "}
        <Link href="/en/blog">internal link</Link> and an{" "}
        <Link href="https://example.com">external one</Link>.
      </Paragraph>
      <UnorderedList>
        <ListElement>First item</ListElement>
        <ListElement>Second item</ListElement>
      </UnorderedList>
      <OrderedList>
        <ListElement>Generate a key</ListElement>
        <ListElement>Sign the message</ListElement>
      </OrderedList>
    </div>
  ),
};

export const Quotes: Story = {
  render: () => (
    <div className="max-w-2xl">
      <Blockquote>
        <p>A plain quote.</p>
      </Blockquote>
      {(["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"] as const).map(
        (type) => (
          <Blockquote key={type}>
            <p>{`[!${type}] Callout: ${type.toLowerCase()}.`}</p>
          </Blockquote>
        )
      )}
      <BigQuote>One idea worth stopping at.</BigQuote>
    </div>
  ),
};
