import type { ReactNode } from "react";
import { ScrollText } from "lucide-react";
import type { Step } from "../types";
import { RichText } from "./rich-text";

/**
 * A problem statement laid out by its content: a title, the setup, the given
 * values large, and a table.
 */
export function StatementSheet({
  step,
  children,
  note,
}: {
  step: Step;
  children: ReactNode;
  /** Shown last, after the values. */
  note?: ReactNode;
}) {
  const { label, facts, table } = step;
  return (
    <section className="mt-8 rounded-md border border-rule-strong px-6 py-5 min-[52rem]:max-lg:-mx-12 [&_strong]:text-(--primary-900)">
      <h2 className="mb-5 flex items-center gap-2.5 text-2xl font-bold tracking-tight text-(--primary-900)">
        <ScrollText aria-hidden className="size-6 shrink-0" />
        {label}
      </h2>
      {children}
      {facts && (
        <div className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-2 text-xl text-ink-heading [&_.katex]:text-(--primary-900)!">
          {facts.map((fact) => (
            <span key={fact}>
              <RichText text={fact} />
            </span>
          ))}
        </div>
      )}
      {table && (
        // The same markup as a markdown table in an article.
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th />
                {table.columns.map((column) => (
                  <th key={column} scope="col">
                    <RichText text={column} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  {row.cells.map((cell, index) => (
                    <td key={index}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {note}
    </section>
  );
}
