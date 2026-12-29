export interface ReadingListItem {
  slug: string;
  postPath: string;
  order?: number;
  description?: string;
}

/** An article that's announced but not out yet: it has a title, and no link. */
export interface UpcomingItem {
  slug: string;
  title: string;
  order?: number;
}

export interface ReadingListModule {
  slug: string;
  title: string;
  description: string;
  /** Published articles only. Empty when the whole module is still upcoming. */
  items: ReadingListItem[];
  upcoming: UpcomingItem[];
}

export interface ReadingList {
  slug: string;
  title: string;
  description: string;
  /** Questions the list answers; the homepage shows one of them. */
  questions?: string[];
  modules: ReadingListModule[];
  /** Flattened published items across all modules, in module-then-item order. Kept for existing consumers (navigation, sitemap, static params) that don't need module grouping. */
  items: ReadingListItem[];
  coverImage?: string;
  ongoing?: boolean;
}
