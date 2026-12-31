---
title: 'Every component'
titleTag: 'Every component - Fixtures'
date: '2026-01-15'
author: fixture-writer
thumbnail: /images/fixtures/square.png
tags:
  - cryptography
  - mathematics
description: 'A dummy article that uses every markdown construct'
readingTime: 3 min
---

This is dummy content. It uses every construct an article can, so the build check renders them all and Storybook can show them. It has **bold**, _italic_, `inline code`, an [internal link](/en/blog/fixtures/second-article), an [external link](https://example.com) and a [link to a draft](/en/blog/fixtures/hidden-draft), which a visible article shows as plain text.

## Lists and quotes

- An unordered item
- Another one, with math: $a^2 + b^2 = c^2$

1. Generate a key
2. Sign the message

> A plain quote.

> [!NOTE]
> A note callout.

> [!WARNING]
> A warning callout.

---

## Math

Inline math such as $y^2 = x^3 + 7$ sits in the sentence, and a block stands alone:

$$
\sum_{i=1}^{n} i = \frac{n(n-1)}{2} + n
$$

### A table

| Curve | Field | Security |
| --- | --- | --- |
| secp256k1 | $\mathbb{F}_p$ | 128 bits |
| BLS12-381 | $\mathbb{F}_{p^{12}}$ | 128 bits |

## Code

```typescript
export function add(a: number, b: number): number {
  return a + b;
}
```

```python run
print(sum(range(10)))
```

## Images

<figure>
  <img
    src="/images/fixtures/square.png"
    alt="A purple square"
    title="The curve $y^2 = x^3 + 7$ [zoom]"
    width="500"
  />
</figure>

<figure>
  <img src="/images/fixtures/square.png" alt="A purple square" title="*Written literally*" width="300" />
</figure>

## Embeds

<video-embed src="https://www.youtube.com/watch?v=K026C5YaB3A&t=20s" />

<interactive src="fixtures/all-components/hello" title="A fixture embed" />

::: big-quote
A big quote, with math: $e^{i\pi} = -1$
:::

<div class="key-concepts">
<div class="concept">

#### Fixture

Dummy content with the shape of the real thing.

</div>
<div class="concept">

#### Build check

The site is built from it on every pull request: $1 + 1 = 2$.

</div>
</div>
