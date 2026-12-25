export const QUESTION_TYPES = {
    SINGLE_CHOICE: "single_choice",
    MULTI_CHOICE: "multi_choice",
    SEQUENCING: "sequencing",
    INPUT: "input",
    MATCHING: "matching",
    BUCKET_SORT: "bucket_sort",
    FILL_IN_THE_BLANKS: "fill_blank"    
} as const;

/** Questions authored as "range" are "input" questions under their old name. */
export function normalizeQuestionType(type: string): string {
  return type === "range" ? QUESTION_TYPES.INPUT : type;
}
