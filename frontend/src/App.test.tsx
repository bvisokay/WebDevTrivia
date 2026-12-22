import { afterEach, describe, expect, it, vi } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { mockApi, renderApp } from "./test/utils"

const ADMIN = { id: 1, email: "admin@example.com", role: "admin" }
const QUIZ = [
  { id: 1, category: "html", question: "Largest heading?", correct_answer: "<h1>", incorrect_answers: ["<h6>", "<head>", "<big>"] },
  { id: 2, category: "css", question: "Text color property?", correct_answer: "color", incorrect_answers: ["font-color", "fg", "ink"] }
]

afterEach(() => vi.unstubAllGlobals())

describe("routing and auth guard", () => {
  it("redirects anonymous users from /manage to the login page", async () => {
    mockApi(url => (url === "/api/auth/me" ? { status: 401, body: { detail: "Not authenticated" } } : undefined))
    renderApp("/manage")
    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument()
    expect(screen.queryByText("Manage")).not.toBeInTheDocument()
  })

  it("shows the manage page and admin nav for an admin", async () => {
    mockApi(url => {
      if (url === "/api/auth/me") return { body: ADMIN }
      if (url === "/api/categories") return { body: [{ id: 1, name: "html", question_count: 0 }] }
      if (url === "/api/questions") return { body: [] }
    })
    renderApp("/manage")
    expect(await screen.findByText("Categories (1)")).toBeInTheDocument()
    expect(screen.getByText(/No questions yet/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument()
  })

  it("logs in and returns to the requested page", async () => {
    let loggedIn = false
    mockApi((url, init) => {
      if (url === "/api/auth/me") return loggedIn ? { body: ADMIN } : { status: 401, body: {} }
      if (url === "/api/auth/login" && init.method === "POST") {
        loggedIn = true
        return { body: ADMIN }
      }
      if (url === "/api/auth/logout") return { status: 204 }
    })
    renderApp("/profile")
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText("Email"), "admin@example.com")
    await user.type(screen.getByLabelText("Password"), "secret-password")
    await user.click(screen.getByRole("button", { name: "Login" }))
    expect(await screen.findByText("Signed in as admin@example.com.")).toBeInTheDocument()
  })

  it("shows the not-found page for unknown routes", async () => {
    mockApi(() => ({ status: 401, body: {} }))
    renderApp("/nope")
    expect(await screen.findByRole("heading", { name: "Not Found" })).toBeInTheDocument()
  })
})

describe("playing a game", () => {
  it("plays through and shows results", async () => {
    const fetchMock = mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url.startsWith("/api/quiz")) return { body: QUIZ }
    })
    renderApp("/")
    const user = userEvent.setup()

    await user.click(await screen.findByRole("button", { name: "Start Quiz" }))
    // asked for 5, only 2 exist
    expect(await screen.findByText("Largest heading?")).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([u]) => u === "/api/quiz?amount=5")).toBe(true)
    expect(screen.getByText("As many Qs as possible")).toBeInTheDocument()
    expect(screen.getByText("Question: 1 / 2")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "<h1>" }))
    expect(screen.getByText("Score: 1")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Next Question" }))

    expect(screen.getByText("Text color property?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "ink" }))
    await waitFor(() => expect(screen.getByText("(1 out of 2)")).toBeInTheDocument())
    expect(screen.getByText("50%")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Home" }))
    expect(screen.getByRole("button", { name: "Start Quiz" })).toBeInTheDocument()
  })

  it("flashes a message when a category has no questions", async () => {
    mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url.startsWith("/api/quiz")) return { body: [] }
    })
    renderApp("/")
    await userEvent.click(await screen.findByRole("button", { name: "Start Quiz" }))
    expect(await screen.findByText("No Questions for that category")).toBeInTheDocument()
  })
})
