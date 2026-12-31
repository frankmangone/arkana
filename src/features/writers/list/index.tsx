import type { Writer } from "@/lib/writers";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { WriterCard } from "./components/writer-card";
import type { Dictionary } from "@/lib/dictionaries";

interface WritersPageProps {
  dictionary: Dictionary;
  lang: string;
  writers: Writer[];
}

export function WritersPage(props: WritersPageProps) {
  const { lang, dictionary, writers } = props;
  const visibleWriters = writers.filter((writer) => writer.visible !== false);

  return (
    <div className="container">
      <PageHeader
        lang={lang}
        title={dictionary.writers.title}
        description={dictionary.writers.description}
      />

      {visibleWriters.length === 0 && (
        <EmptyState
          title={dictionary.writers.noWriters}
          description={dictionary.writers.noWritersDescription}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {visibleWriters.map((writer) => (
          <WriterCard key={writer.slug} writer={writer} lang={lang} />
        ))}
      </div>
    </div>
  );
}
