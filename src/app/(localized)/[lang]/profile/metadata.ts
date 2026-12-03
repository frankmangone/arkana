import { Metadata } from "next";
import { generateBaseMetadata } from "@/lib/metadata-utils";

interface ProfilePageParams {
  lang: string;
}

interface ProfilePageProps {
  params: Promise<ProfilePageParams>;
}

export async function generateMetadata({
  params,
}: ProfilePageProps): Promise<Metadata> {
  const { lang } = await params;

  return {
    ...generateBaseMetadata({
      lang,
      path: "profile",
      title: "Arkana | Profile",
      description: "Your profile on Arkana.",
      type: "website",
    }),
    robots: { index: false, follow: false },
  };
}
