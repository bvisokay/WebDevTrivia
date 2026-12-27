import type { Category, CsvRow, ImportResult, Question, QuestionInput, QuizQuestion, User } from "../lib/types"

export class ApiError extends Error {
  status: number
  messages: string[]

  constructor(status: number, messages: string[]) {
    super(messages.join("; ") || `Request failed (${status})`)
    this.status = status
    this.messages = messages
  }
}

type ValidationDetail = { loc?: (string | number)[]; msg?: string }

/** Turn FastAPI's {detail: string | ValidationDetail[]} into readable messages. */
function messagesFrom(body: unknown): string[] {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === "string") return [detail]
  if (Array.isArray(detail)) {
    return (detail as ValidationDetail[]).map(d => {
      const msg = (d.msg ?? "Invalid value").replace(/^Value error, /, "")
      const loc = (d.loc ?? []).filter(p => p !== "body")
      if (loc[0] === "rows" && typeof loc[1] === "number") return `Row ${loc[1] + 1}${loc[2] ? ` (${loc[2]})` : ""}: ${msg}`
      return loc.length ? `${loc.join(".")}: ${msg}` : msg
    })
  }
  return []
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" }
  if (method !== "GET") headers["X-Requested-With"] = "fetch" // required by the backend's CSRF guard
  if (body !== undefined) headers["Content-Type"] = "application/json"

  const res = await fetch(path, {
    method,
    headers,
    credentials: "same-origin",
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  if (res.status === 204) return undefined as T
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, messagesFrom(data))
  return data as T
}

export const api = {
  // auth
  me: () => request<User>("GET", "/api/auth/me"),
  login: (email: string, password: string) => request<User>("POST", "/api/auth/login", { email, password }),
  logout: () => request<void>("POST", "/api/auth/logout"),
  changePassword: (old_password: string, new_password: string) =>
    request<void>("PATCH", "/api/auth/password", { old_password, new_password }),

  // categories
  categories: () => request<Category[]>("GET", "/api/categories"),
  createCategory: (name: string) => request<Category>("POST", "/api/categories", { name }),
  renameCategory: (id: number, name: string) => request<Category>("PATCH", `/api/categories/${id}`, { name }),
  deleteCategory: (id: number) => request<void>("DELETE", `/api/categories/${id}`),

  // play
  quiz: (amount: number, categoryId?: number) => {
    const params = new URLSearchParams({ amount: String(amount) })
    if (categoryId !== undefined) params.set("category_id", String(categoryId))
    return request<QuizQuestion[]>("GET", `/api/quiz?${params}`)
  },

  // manage
  questions: () => request<Question[]>("GET", "/api/questions"),
  createQuestion: (q: QuestionInput) => request<Question>("POST", "/api/questions", q),
  updateQuestion: (id: number, q: QuestionInput) => request<Question>("PATCH", `/api/questions/${id}`, q),
  deleteQuestion: (id: number) => request<void>("DELETE", `/api/questions/${id}`),
  importQuestions: (rows: CsvRow[]) => request<ImportResult>("POST", "/api/questions/import", { rows }),

  // support
  /** `fax` is the hidden honeypot field: always empty for real visitors. */
  support: (name: string, email: string, message: string, fax: string) =>
    request<void>("POST", "/api/support", { name, email, message, fax })
}

export function errorMessages(err: unknown, fallback = "Something went wrong"): string[] {
  if (err instanceof ApiError && err.messages.length) return err.messages
  return [fallback]
}
