# Interactive demos

Short interactive exercises at `/en/demos/<name>/`. They are unlisted: not linked
from the site, not in the sitemap and marked `noindex`.

| Part | Lives in |
|---|---|
| Exercise text, random problem, answer checks | `arkana-content/demos/`, reached through `src/data/demos` |
| Renderer and step format | `src/features/demos/` |
| Which demos exist, and their URLs | `src/features/demos/registry.ts` |

An exercise is a generator that yields steps and receives the player's answers
(`types.ts`). The screen is rebuilt from a random seed plus the answers, so the
generator must be deterministic for a given `random`.

## Local setup

```
ln -s ../../../arkana-content/demos src/data/demos
```

## Publishing

Run **Publish demos** in arkana-content, then deploy the frontend. A new exercise
also needs a line in the registry and a stand-in under `fixtures/data/demos/`,
which is what the pull request check builds against.
