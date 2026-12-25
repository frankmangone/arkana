import { Metadata } from "next";
import { getPostBySlug } from "@/features/posts/actions";
import { ReadingListPostPageProps } from "./page";
import { getPostFromReadingList } from "@/lib/reading-lists";
import { generateBaseMetadata } from "@/lib/metadata-utils";
import { postPageTitle } from "@/lib/posts/page-title";
import { getAvailablePostLanguages } from "@/lib/posts/translations";

export async function generateMetadata({
  params,
}: ReadingListPostPageProps): Promise<Metadata> {
  const { lang, id, post: postId } = await params;
  const postFromReadingList = getPostFromReadingList({
    lang,
    id,
    postId,
  });

  if (!postFromReadingList) {
    return {
      title: "Post Not Found",
      description: "The requested post could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const post = await getPostBySlug(postFromReadingList.postPath, lang);

  if (!post) {
    return {
      title: "Post Not Found",
      description: "The requested post could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const image = post.metadata.thumbnail || "/images/arkana-default-og.png";
  const [folder, fileSlug] = postFromReadingList.postPath.split("/");
  const availableLanguages = await getAvailablePostLanguages(folder, fileSlug);

  return generateBaseMetadata({
    lang,
    path: `reading-lists/${id}/${postId}`,
    title: postPageTitle(post.metadata),
    description: post.metadata.description!,
    image,
    ogTitle: post.metadata.title,
    siteName: "Arkana Blog",
    type: "article",
    publishedTime: post.metadata.date,
    authors: [post.metadata.author],
    tags: post.metadata.tags,
    keywords: post.metadata.tags,
    canonicalPath: `blog/${postFromReadingList.postPath}`,
    availableLanguages,
    noindex: post.metadata.visible === false,
  });
}
