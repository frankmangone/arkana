export interface Post {
  content: string;
  metadata: PostMetadata;
}

export interface PostMetadata {
  title: string;
  titleTag?: string; // <title> of the post page; defaults to title
  date: string;
  author: string;
  tags: string[];
  thumbnail?: string;
  image?: string;
  description?: string;
  readingTime?: string;
  mediumUrl?: string;
  visible?: boolean;
  contentHash?: string;
}
