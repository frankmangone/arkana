---
name: components
description: Use when writing or changing UI in arkana-frontend - adding a page, button, link styled as a button, card, header, form field, dialog, menu, tag, embed or quiz element - and before creating a new component or styling one by hand.
---

# Arkana component library

Reuse what is listed here. Paths are relative to `src/`. Run `pnpm storybook`
(port 6006) to see the components that have a story.

## Buttons

`<Button>` with no `variant` is the primary call to action, as on the homepage.

| Need | Write |
|---|---|
| Primary action | `<Button>` |
| Page-level call to action (hero, signup) | `<Button size="xl">` |
| Compact action (card header, toolbar) | `<Button size="sm">` |
| Secondary action | `<Button variant="outline">` |
| Quiet action (cancel, skip, icon tool) | `<Button variant="ghost">` |
| A link that looks like a button | `<Link className={buttonVariants({ size: "xl" })}>`, with `Link` from `next/link` |

The `Link` in the article content table below is for prose: it adds an
underline, so it is the wrong one for buttons and navigation.

Sizes: `sm`, `default`, `lg`, `xl`, `icon`. `className` on a button is for
layout (width, margin). Colour and shape come from the variant; if none fits,
add a variant in `components/ui/button.tsx`.

These are deliberately their own designs, so leave them as they are:
`features/quiz/components/take-quiz-button.tsx` (glyph lattice), the coral
button in `components/ui/buy-me-coffee/`, and the quiz answer tiles.

## Page structure

- An index page is a `div` with class `container`, built in `features/`. Its
  route under `app/(localized)/[lang]/` wraps it in `MainLayout`.
- Visible text comes from the dictionaries (`getDictionary(lang)`), in en, es
  and pt.
- Index pages open with `PageHeader` (`lang`, `title`, optional `eyebrow`,
  `description`).
- Pages are wrapped in `MainLayout`; the homepage uses `HomeLayout`, sign-in
  pages `AuthLayout`.
- Colours come from the tokens in `app/globals.css`: `surface-*`, `ink-*`,
  `rule`, `rule-strong`, `primary-*`.

## Basic pieces

| Component | File | Use for | Story |
|---|---|---|---|
| ArkanaPattern | `components/ui/arkana-pattern.tsx` | A single Arkana symbol; `elements` flags light its lines (both centre diagonals off draws a filled diamond); `lineWidth` sets the stroke | yes |
| Button, buttonVariants | `components/ui/button.tsx` | All buttons | yes |
| Input, searchInputClassName | `components/ui/input.tsx` | Text fields, the large search field | yes |
| Card and its parts | `components/ui/card.tsx` | Bordered surface | yes |
| Badge | `components/ui/badge.tsx` | Small uppercase label | yes |
| Tag, TagList | `components/ui/tag.tsx`, `components/ui/tag-list.tsx` | Article tags, linking to the blog search | yes |
| Avatar | `components/ui/avatar.tsx` | Round user image with fallback | yes |
| Dialog | `components/ui/dialog.tsx` | Modals | yes |
| DropdownMenu | `components/ui/dropdown-menu.tsx` | Menus | yes |
| Toaster (`toast` from `sonner`) | `components/ui/sonner.tsx` | Transient messages | yes |
| Separator | `components/ui/separator.tsx` | Hairline | yes |
| SectionDivider | `components/ui/section-divider.tsx` | Glyph between two rules | yes |
| ArkanaSpinner | `components/ui/arkana-spinner.tsx` | Loading | yes |
| ProgressMarkers | `components/ui/progress-markers.tsx` | Step diamonds | yes |
| EmbedCard | `components/ui/embed/embed-card.tsx` | Frame for anything interactive in an article | yes |
| PageHeader | `components/ui/page-header.tsx` | Breadcrumbs and title of an index page | yes |
| Breadcrumbs | `components/breadcrumbs.tsx` | Trail (`onBrand`, `onPhoto` on dark heroes) | in PageHeader |
| EmptyState | `components/empty-state.tsx` | Nothing to show | yes |

## Article content

| File | Use for |
|---|---|
| `components/ui/paragraph.tsx`, `components/ui/lists.tsx`, `components/ui/link.tsx` | Prose (story: yes) |
| `components/ui/blockquote.tsx`, `components/ui/big-quote.tsx` | Quotes and `[!NOTE]` callouts (story: yes) |
| `components/ui/python-playground/` | Runnable Python cell (story: yes) |
| `components/ui/post-content/` | Markdown to article (story: yes, from the article in `fixtures/`) |
| `components/ui/post-header.tsx` | Article hero |
| `components/ui/anchored-heading.tsx` | Headings with anchor links |
| `components/ui/figures.tsx`, `components/ui/zoomable-image.tsx` | Images and captions |
| `components/ui/video-embed.tsx`, `components/ui/embed/interactive.tsx`, `components/ui/div-switch.tsx` | Videos and interactive embeds |
| `components/ui/key-concepts.tsx`, `components/ui/key-concepts-modal.tsx` | Key concept cards |
| `components/ui/latex-text.tsx` | LaTeX inside plain strings |
| `components/ui/table-of-contents.tsx`, `components/ui/reading-progress.tsx`, `components/ui/resume-reading.tsx`, `components/ui/hash-scroll-fix.tsx` | Moving around an article |

## Bigger blocks

| File | Use for |
|---|---|
| `components/ui/post-card.tsx` | Article card (story: yes) |
| `components/ui/featured-post-card.tsx` | Large article card |
| `components/ui/tinted-thumbnail.tsx`, `components/ui/cover-backdrop.tsx` | Purple-tinted covers |
| `components/ui/masonry-columns.tsx`, `components/ui/infinite-masonry-feed.tsx`, `components/ui/end-of-feed.tsx` | Feeds of cards |
| `components/ui/post-actions/` | Like, bookmark, comment, mark as read; `concepts-learned.tsx` names the concepts under a finished article |
| `components/ui/comments/` | Comment section |
| `components/ui/buy-me-coffee/` | Tip widget |
| `components/ui/subscribe-card.tsx` | Newsletter card: lattice art, title, email field. `split` on the homepage, `stacked` in the popup (story: yes) |
| `components/ui/subscribe-prompt-modal/` | Newsletter popup |
| `components/ui/footer.tsx` | Site footer |

## Site chrome, brand and plumbing

| File | Use for |
|---|---|
| `components/layouts/` | Page layouts, navbar, mobile menu |
| `components/auth-button.tsx`, `components/language-switcher.tsx`, `components/notification-bell.tsx`, `components/notification-row.tsx`, `components/subscribe-menu-item.tsx` | Navbar and account controls |
| `components/social-links.tsx` | A writer's social icons |
| `components/not-found-in-language.tsx`, `components/not-found-reading-list.tsx` | Not-found pages |
| `components/hero-band.tsx` | Full-width band opening a page with no photo: lit in a colour, faint lattice (concept pages, demos) |
| `components/arkana-strip.tsx`, `components/decoder-sigil.tsx`, `components/glyph-rain.tsx`, `components/decrypted-text.tsx` | Arkana glyphs and decode effects |
| `components/ui/key-sigils.tsx` | Glyph sigils for key concepts |
| `components/ui/glyph-mosaic.tsx` | Diamond lattice art (`coffee`, `brand`, `brandStacked`) |
| `components/providers/` | Auth, sign-in, query and wallet context |
| `components/theme-provider.tsx`, `components/analytics-script.tsx` | App setup |

## Worth reusing from features

| File | Use for |
|---|---|
| `features/home/components/section-heading.tsx` | Section title with a "see all" link |
| `features/quiz/components/question-card.tsx` | A quiz question (story: yes) |
| `features/concepts/components/concept-page.tsx` | A concept page: a plain hero with its links, then its articles and what it opens |
| `features/quiz/components/glyph-rail.tsx` | The quiz glyph lattice |
| `features/reading-lists/list/components/reading-list-card.tsx` | Reading list card |
| `features/writers/list/components/writer-card.tsx` | Writer card (story: yes) |

## Adding a component

1. Put a basic piece in the ui folder of src/components; keep something used by one feature in
   that feature's components folder.
2. Add it to a table above. `components/catalogue.test.ts` fails until every
   file under src/components is listed, and when a listed path is gone.
3. Add a story in `stories/` (top level, outside `src/`) and run
   `pnpm storybook:check`. Neither `pnpm build` nor CI runs these.
