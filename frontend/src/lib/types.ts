// Shapes returned by the FastAPI backend (see backend/trivia_api/schemas.py).

export type User = {
  id: number
  email: string
  role: "admin"
}

export type Category = {
  id: number
  name: string
  question_count: number
}

export type QuizQuestion = {
  id: number
  category: string
  question: string
  correct_answer: string
  incorrect_answers: string[]
}

export type Question = QuizQuestion & {
  category_id: number
  difficulty: string
  created_at: string
}

export type QuestionInput = {
  category_id: number
  question: string
  correct_answer: string
  incorrect_answers: [string, string, string]
}

/** One row of the CSV import/export format. */
export type CsvRow = {
  category: string
  question: string
  correct_answer: string
  incorrect_answer_1: string
  incorrect_answer_2: string
  incorrect_answer_3: string
}

export type ImportResult = {
  imported: number
  skipped: number
  categories_created: string[]
}

export type QuestionsState = QuizQuestion & {
  answers: string[]
}

export type AnswerObject = {
  question: string
  answer: string
  correct: boolean
  correctAnswer: string
}
