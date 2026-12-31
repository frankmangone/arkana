# Fixtures

Dummy content with the shape of what the deploy pulls from the backend and the
VPS. CI builds the site from it on every pull request (`.github/workflows/check.yml`).

- `data/` goes to `src/data/`, `images/` to `public/images/`.
- `data/content/en/fixtures/all-components.md` uses every markdown construct.
  Storybook renders it too (Article/Full article).
- When an article gains a new construct, or a JSON file a new field, add it here.

`node scripts/apply-fixtures.js` does the copy, and refuses to run over existing
content. To try the check on your machine, use a fresh clone, never your working
copy: there `src/data` links into arkana-content.
