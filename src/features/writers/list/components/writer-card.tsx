import Image from "next/image";
import Link from "next/link";
import { SocialLinks } from "@/components/social-links";
import { Card } from "@/components/ui/card";
import type { Writer } from "@/lib/writers";
import { withLocalePath, withSiteUrl } from "@/lib/site-config";

interface WriterCardProps {
  writer: Writer;
  lang: string;
}

export function WriterCard({ writer, lang }: WriterCardProps) {
  const profileUrl = withLocalePath(lang, `writers/${writer.slug}`);

  return (
    <Card className="items-center gap-6 p-6 text-center hover:border-rule-strong sm:flex-row sm:items-start sm:text-left">
      <Image
        src={
          writer.avatarUrl ? withSiteUrl(writer.avatarUrl) : "/placeholder.svg"
        }
        alt=""
        width={96}
        height={96}
        className="size-24 shrink-0 rounded-full border border-rule object-cover"
      />
      <div className="flex min-w-0 flex-col items-center gap-4 sm:items-start">
        <div>
          <h2 className="mb-2 text-xl font-semibold tracking-tight">
            <Link
              href={profileUrl}
              className="text-ink-heading transition-colors hover:text-primary-800"
            >
              {writer.name}
            </Link>
          </h2>
          <p className="text-sm text-ink-muted">{writer.bio?.[lang]}</p>
        </div>
        <SocialLinks author={writer} />
      </div>
    </Card>
  );
}
