import Papa from "papaparse"
import type { CsvRow, Question } from "./types"

// Limits mirror backend/trivia_api/schemas.py
export const LIMITS = {
  categoryMin: 3,
  categoryMax: 40,
  question: 250,
  answer: 100,
  importRows: 100
} as const

/** Unbiased Fisher-Yates shuffle (returns a new array). */
export function shuffleArray<T>(array: readonly T[], random: () => number = Math.random): T[] {
  const out = [...array]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function normalizeCategoryName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "-")
}

export function validateCategoryName(raw: string): string | null {
  const name = normalizeCategoryName(raw)
  if (!name) return "Category name must not be empty"
  if (name.length < LIMITS.categoryMin) return `Category name must be at least ${LIMITS.categoryMin} characters`
  if (name.length > LIMITS.categoryMax) return `Category name cannot exceed ${LIMITS.categoryMax} characters`
  return null
}

/** Same rules as the backend; returns a list of problems (empty if valid). */
export function validateAnswers(correct: string, incorrect: string[]): string[] {
  const errors: string[] = []
  const all = [correct, ...incorrect].map(a => a.trim())
  if (all.some(a => !a)) errors.push("No answers may be left empty")
  if (all.some(a => a.length > LIMITS.answer)) errors.push(`Answers cannot exceed ${LIMITS.answer} characters`)
  const lowered = incorrect.map(a => a.trim().toLowerCase())
  if (lowered.includes(correct.trim().toLowerCase())) errors.push("Correct answer cannot match an incorrect answer")
  if (new Set(lowered).size !== lowered.length) errors.push("Incorrect answers must all be different")
  return errors
}

export const CSV_COLUMNS: (keyof CsvRow)[] = [
  "category",
  "question",
  "correct_answer",
  "incorrect_answer_1",
  "incorrect_answer_2",
  "incorrect_answer_3"
]

export type ParsedCsv = { rows: CsvRow[]; errors: string[] }

/** Parse CSV text in the export format, with per-row validation. */
export function parseQuestionsCsv(text: string): ParsedCsv {
  const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy", transformHeader: h => h.trim() })
  const errors: string[] = []
  const fields = result.meta.fields ?? []
  const missing = CSV_COLUMNS.filter(c => !fields.includes(c))
  if (missing.length) return { rows: [], errors: [`Missing column(s): ${missing.join(", ")}`] }

  const rows = result.data.map(r => Object.fromEntries(CSV_COLUMNS.map(c => [c, (r[c] ?? "").trim()])) as CsvRow)
  if (!rows.length) errors.push("The file has no questions")
  if (rows.length > LIMITS.importRows) errors.push(`At most ${LIMITS.importRows} questions can be imported at once`)

  rows.forEach((row, i) => {
    const problems: string[] = []
    const catError = validateCategoryName(row.category)
    if (catError) problems.push(catError)
    if (!row.question) problems.push("Question is empty")
    if (row.question.length > LIMITS.question) problems.push(`Question cannot exceed ${LIMITS.question} characters`)
    problems.push(...validateAnswers(row.correct_answer, [row.incorrect_answer_1, row.incorrect_answer_2, row.incorrect_answer_3]))
    problems.forEach(p => errors.push(`Row ${i + 1}: ${p}`))
  })
  return { rows, errors }
}

export function questionsToCsv(questions: Question[]): string {
  return Papa.unparse(
    questions.map(q => ({
      category: q.category,
      question: q.question,
      correct_answer: q.correct_answer,
      incorrect_answer_1: q.incorrect_answers[0],
      incorrect_answer_2: q.incorrect_answers[1],
      incorrect_answer_3: q.incorrect_answers[2]
    })),
    { columns: CSV_COLUMNS }
  )
}

export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
