import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  KeyConceptsModal,
  KeyConceptsTrigger,
} from "@/components/ui/key-concepts-modal";
import { PostMarkdown } from "@/components/ui/post-content/post-markdown";
import { splitKeyConcepts } from "@/components/ui/post-content/validate-key-concepts";
import { SectionDivider } from "@/components/ui/section-divider";
import { TableOfContents } from "@/components/ui/table-of-contents";
import enDictionary from "@/lib/dictionaries/en.json";
import article from "../fixtures/data/content/en/fixtures/all-components.md?raw";

const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;
const { body, deck } = splitKeyConcepts(article.replace(FRONTMATTER, ""));
const HIDDEN = new Set(["en/fixtures/hidden-draft"]);
const IMAGE_SIZES = {
  "/images/fixtures/square.png": { width: 600, height: 600 },
};
const { keyConcepts } = enDictionary;

const meta = { title: "Article/Full article" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every markdown construct, from the article CI builds. */
export const EveryComponent: Story = {
  render: () => (
    <div
      data-post-body
      className="prose prose-gray dark:prose-invert relative mx-auto max-w-3xl"
    >
      <TableOfContents content={body} />
      {deck ? (
        <SectionDivider>
          <KeyConceptsTrigger label={keyConcepts.tldr} />
        </SectionDivider>
      ) : (
        <SectionDivider />
      )}
      <PostMarkdown
        content={body}
        hiddenPostKeys={HIDDEN}
        imageSizes={IMAGE_SIZES}
      />
      {deck && (
        <KeyConceptsModal
          label={keyConcepts.title}
          closeLabel={keyConcepts.close}
          deck={
            <PostMarkdown
              content={deck}
              hiddenPostKeys={HIDDEN}
              keyConceptsDictionary={keyConcepts}
            />
          }
        />
      )}
    </div>
  ),
};
