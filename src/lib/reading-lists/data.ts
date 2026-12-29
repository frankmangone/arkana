import fs from "fs";
import path from "path";
import matter from "gray-matter";
import {
  ReadingList,
  ReadingListItem,
  ReadingListModule,
  UpcomingItem,
} from "./types";

interface RawTranslation {
  title: string;
  description: string;
  questions?: string[];
}

interface RawItem {
  slug: string;
  postPath: string;
  order?: number;
}

interface RawModule {
  slug: string;
  translations: Record<string, RawTranslation>;
  items: RawItem[];
}

interface RawReadingList {
  slug: string;
  coverImage?: string;
  ongoing?: boolean;
  translations: Record<string, RawTranslation>;
  modules: RawModule[];
}

const DATA_DIR = path.join(process.cwd(), "src", "data", "reading-lists");
const CONTENT_DIR = path.join(process.cwd(), "src", "data", "content");

// Deliberately uncached: these JSON files are hand-edited during local dev, and
// Next's file watcher doesn't know to invalidate a plain fs.readFileSync() call
// the way it does for source files. Re-reading a handful of small JSON files
// is negligible next to everything else a page render already does.
function loadRawReadingLists(): RawReadingList[] {
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((file) => file.endsWith(".json"));

  return files.map((file) => {
    const raw = fs.readFileSync(path.join(DATA_DIR, file), "utf8");
    return JSON.parse(raw) as RawReadingList;
  });
}

interface PostStatus {
  title: string;
  visible: boolean;
}

// Null when the article has no file in that language: a module can be
// translated before its articles are.
function getPostStatus(postPath: string, lang: string): PostStatus | null {
  const file = path.join(CONTENT_DIR, lang, `${postPath}.md`);
  if (!fs.existsSync(file)) {
    return null;
  }

  const { data } = matter(fs.readFileSync(file, "utf8"));
  return { title: data.title, visible: data.visible !== false };
}

function resolveModule(raw: RawModule, lang: string): ReadingListModule | null {
  const translation = raw.translations[lang];
  if (!translation) {
    return null;
  }

  const items: ReadingListItem[] = [];
  const upcoming: UpcomingItem[] = [];

  const rawItems = [...raw.items].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  for (const { slug, postPath, order } of rawItems) {
    const post = getPostStatus(postPath, lang);
    if (post?.visible) {
      items.push({ slug, postPath, order });
    } else if (post) {
      upcoming.push({ slug, title: post.title, order });
    }
  }

  if (items.length === 0 && upcoming.length === 0) {
    return null;
  }

  return {
    slug: raw.slug,
    title: translation.title,
    description: translation.description,
    items,
    upcoming,
  };
}

function resolveReadingList(
  raw: RawReadingList,
  lang: string
): ReadingList | null {
  const translation = raw.translations[lang];
  if (!translation) {
    return null;
  }

  const modules = raw.modules
    .map((rawModule) => resolveModule(rawModule, lang))
    .filter((module): module is ReadingListModule => module !== null);

  const items = modules.flatMap((module) => module.items);

  if (items.length === 0) {
    return null;
  }

  return {
    slug: raw.slug,
    title: translation.title,
    description: translation.description,
    questions: translation.questions,
    coverImage: raw.coverImage,
    ongoing: raw.ongoing,
    modules,
    items,
  };
}

export function getAllReadingListsForLang(lang: string): ReadingList[] {
  return loadRawReadingLists()
    .map((raw) => resolveReadingList(raw, lang))
    .filter((list): list is ReadingList => list !== null);
}
