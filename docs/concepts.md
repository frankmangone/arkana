# Concepts

Short pages, one per concept, linked into a map at `/en/concepts/`. Both are
unlisted: `noindex`, not linked from the site, not in the sitemap, English only.
Why things are the way they are is logged in `docs/concept-graph.md` in the
content repo.

## Publishing

1. Merge the content change in `arkana-content` (`concepts/en/<slug>.md`).
2. Run **Publish concepts** there. The backend validates and stores them.
3. Run **Deploy** here. The build pulls them (`scripts/pull-concepts.js`).

## "You learned" on finished articles

Under "Article finished!", an article names the concepts it teaches and links to
the map. It shows only when all of these hold:

- the site was built with `NEXT_PUBLIC_CONCEPTS_LEARNED=true`
- the article is in English and some concept lists it in `taughtBy`
- the reader's browser has opened the map at least once

Otherwise the page is unchanged.

To turn it on for the live site, set the repository variable and deploy:

```sh
gh variable set CONCEPTS_LEARNED --body true -R frankmangone/arkana
```

Delete the variable and deploy again to turn it off. Locally, put
`NEXT_PUBLIC_CONCEPTS_LEARNED=true` in `.env.local`.
