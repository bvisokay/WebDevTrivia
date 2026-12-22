import { describe, expect, it } from "vitest"
import { normalizeCategoryName, parseQuestionsCsv, questionsToCsv, shuffleArray, validateAnswers, validateCategoryName } from "./util"
import type { Question } from "./types"

const HEADER = "category,question,correct_answer,incorrect_answer_1,incorrect_answer_2,incorrect_answer_3"

describe("shuffleArray", () => {
  it("returns a permutation without mutating the input", () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffleArray(input)
    expect(out).toHaveLength(5)
    expect([...out].sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })

  it("is roughly uniform (each item lands first ~25% of the time)", () => {
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 }
    const N = 8000
    for (let i = 0; i < N; i++) counts[shuffleArray(["a", "b", "c", "d"])[0]]++
    for (const k of Object.keys(counts)) expect(counts[k] / N).toBeGreaterThan(0.21)
  })
})

describe("category names", () => {
  it("normalizes like the backend", () => {
    expect(normalizeCategoryName("  Web   Dev ")).toBe("web-dev")
  })
  it("validates length", () => {
    expect(validateCategoryName("ab")).toMatch(/at least/)
    expect(validateCategoryName("x".repeat(41))).toMatch(/exceed/)
    expect(validateCategoryName("react")).toBeNull()
  })
})

describe("validateAnswers", () => {
  it("accepts distinct answers", () => {
    expect(validateAnswers("a", ["b", "c", "d"])).toEqual([])
  })
  it("rejects empties and duplicates (case-insensitive)", () => {
    expect(validateAnswers("", ["b", "c", "d"])).toContain("No answers may be left empty")
    expect(validateAnswers("A", ["a", "c", "d"])).toContain("Correct answer cannot match an incorrect answer")
    expect(validateAnswers("a", ["b", "B", "d"])).toContain("Incorrect answers must all be different")
  })
})

describe("parseQuestionsCsv", () => {
  it("parses valid rows and skips blank lines", () => {
    const { rows, errors } = parseQuestionsCsv(`${HEADER}\nhtml,Q1?,yes,no,maybe,never\n\nCSS Tricks,"Q, two?",a,b,c,d\n`)
    expect(errors).toEqual([])
    expect(rows).toHaveLength(2)
    expect(rows[1]).toMatchObject({ category: "CSS Tricks", question: "Q, two?" })
  })

  it("reports missing columns", () => {
    expect(parseQuestionsCsv("category,question\nhtml,Q?").errors[0]).toMatch(/Missing column/)
  })

  it("reports per-row problems with 1-based row numbers", () => {
    const { errors } = parseQuestionsCsv(`${HEADER}\nhtml,Q1?,yes,no,maybe,never\nhtml,,same,same,b,c\n`)
    expect(errors).toEqual(["Row 2: Question is empty", "Row 2: Correct answer cannot match an incorrect answer"])
  })

  it("enforces the import limit", () => {
    const body = Array.from({ length: 101 }, (_, i) => `html,Q${i}?,a,b,c,d`).join("\n")
    expect(parseQuestionsCsv(`${HEADER}\n${body}`).errors[0]).toMatch(/At most 100/)
  })
})

it("questionsToCsv round-trips through the parser", () => {
  const q: Question = {
    id: 1,
    category_id: 1,
    category: "html",
    question: 'Quotes "and", commas?',
    correct_answer: "<h1>",
    incorrect_answers: ["<h2>", "<h3>", "<h4>"],
    difficulty: "easy",
    created_at: "2026-01-01T00:00:00Z"
  }
  const csv = questionsToCsv([q])
  expect(csv.split("\r\n")[0]).toBe(HEADER)
  const { rows, errors } = parseQuestionsCsv(csv)
  expect(errors).toEqual([])
  expect(rows[0]).toEqual({
    category: "html",
    question: 'Quotes "and", commas?',
    correct_answer: "<h1>",
    incorrect_answer_1: "<h2>",
    incorrect_answer_2: "<h3>",
    incorrect_answer_3: "<h4>"
  })
})
