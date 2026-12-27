import { afterEach, describe, expect, it, vi } from "vitest"
import { screen, waitFor, within } from "@testing-library/react"
import userEvent, { PointerEventsCheckLevel } from "@testing-library/user-event"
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
    expect(screen.queryByTestId("confetti")).not.toBeInTheDocument()

    expect(screen.getByText(/^Last question:/)).toHaveTextContent("Last question: Incorrect. The answer is: color")
    // the last question stays up with its verdict, and the earlier one is listed
    expect(screen.getByText("Text color property?")).toBeInTheDocument()
    expect(screen.getByText("Incorrect. The answer is: color")).toBeInTheDocument()
    const review = within(screen.getByRole("region", { name: "Earlier questions" }))
    expect(review.getAllByRole("listitem")).toHaveLength(1)
    expect(review.getByText("1. Largest heading?")).toBeInTheDocument()
    expect(review.getByRole("listitem")).toHaveTextContent("Your answer: <h1> (correct)")

    await user.click(screen.getByRole("button", { name: "Home" }))
    expect(screen.getByRole("button", { name: "Start Quiz" })).toBeInTheDocument()
  })

  it("celebrates a passing score and shows the right answer to a missed question", async () => {
    const quiz = [1, 2, 3, 4].map(id => ({ ...QUIZ[1], id, question: `Question ${id}?` }))
    mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url.startsWith("/api/quiz")) return { body: quiz }
    })
    renderApp("/")
    const user = userEvent.setup()
    await user.click(await screen.findByRole("button", { name: "Start Quiz" }))
    for (const pick of ["ink", "color", "color"]) {
      await user.click(await screen.findByRole("button", { name: pick }))
      expect(screen.queryByTestId("confetti")).not.toBeInTheDocument()
      expect(screen.queryByText("Earlier questions")).not.toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Next Question" }))
    }
    await user.click(screen.getByRole("button", { name: "color" }))

    expect(screen.getByText("75%")).toBeInTheDocument()
    expect(screen.getByTestId("confetti")).toBeInTheDocument()
    const items = within(screen.getByRole("region", { name: "Earlier questions" })).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent("Your answer: ink (incorrect)")
    expect(items[0]).toHaveTextContent("Correct answer: color")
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

  it("returns to the start screen after leaving a game", async () => {
    mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url.startsWith("/api/quiz")) return { body: QUIZ }
    })
    renderApp("/")
    const user = userEvent.setup()
    await user.click(await screen.findByRole("button", { name: "Start Quiz" }))
    await screen.findByText("Largest heading?")
    await user.click(screen.getByRole("link", { name: "About" }))
    await user.click(screen.getByRole("link", { name: "Play" }))
    expect(screen.getByRole("button", { name: "Start Quiz" })).toBeInTheDocument()
  })
})

describe("dialogs", () => {
  it("starts a game with the chosen settings", async () => {
    const fetchMock = mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url === "/api/categories") return { body: [{ id: 7, name: "css", question_count: 12 }] }
      if (url.startsWith("/api/quiz")) return { body: QUIZ }
    })
    renderApp("/")
    const user = userEvent.setup()
    await user.click(await screen.findByRole("button", { name: "Settings" }))
    await user.selectOptions(await screen.findByLabelText("Category"), "css (12)")
    await user.selectOptions(screen.getByLabelText("Number of Questions"), "10")
    await user.click(screen.getByRole("button", { name: "Start" }))
    expect(await screen.findByText("Largest heading?")).toBeInTheDocument()
    const quizUrl = fetchMock.mock.calls.map(([u]) => String(u)).find(u => u.startsWith("/api/quiz"))
    expect(quizUrl).toContain("amount=10")
    expect(quizUrl).toContain("7")
  })

  it("closes on Escape and returns focus to the button that opened it", async () => {
    mockApi(url => {
      if (url === "/api/auth/me") return { status: 401, body: {} }
      if (url === "/api/categories") return { body: [] }
    })
    renderApp("/")
    const user = userEvent.setup()
    const opener = await screen.findByRole("button", { name: "Settings" })
    await user.click(opener)
    expect(await screen.findByRole("dialog", { name: "Settings" })).toBeInTheDocument()
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it("keeps the dialog open when a message is dismissed, then deletes", async () => {
    let failing = true
    mockApi((url, init) => {
      if (url === "/api/auth/me") return { body: ADMIN }
      if (url === "/api/categories") return { body: [{ id: 1, name: "html", question_count: 0 }] }
      if (url === "/api/questions") return { body: [] }
      if (url === "/api/categories/1" && init.method === "DELETE") return failing ? { status: 500, body: {} } : { status: 204 }
    })
    renderApp("/manage")
    // CSS is not loaded in tests, so the pointer-events class on messages has no effect here
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never })
    await user.click(await screen.findByRole("button", { name: "Delete html" }))
    const dialog = screen.getByRole("alertdialog", { name: "Delete Category?" })
    await user.click(within(dialog).getByRole("button", { name: "Delete" }))
    await user.click(await screen.findByRole("button", { name: "close message" }))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    failing = false
    await user.click(within(dialog).getByRole("button", { name: "Delete" }))
    expect(await screen.findByText("Category 'html' deleted")).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })
})

describe("support form", () => {
  async function openForm(response: { status: number; body: unknown }) {
    const fetchMock = mockApi(url => (url === "/api/support" ? response : { status: 401, body: {} }))
    renderApp("/support")
    await screen.findByLabelText("Your Message")
    return { user: userEvent.setup(), posts: () => fetchMock.mock.calls.filter(([url]) => url === "/api/support") }
  }

  it("sends the message with an empty honeypot and confirms", async () => {
    const { user, posts } = await openForm({ status: 201, body: { status: "received" } })
    await user.type(screen.getByLabelText("Name"), "Ada")
    await user.type(screen.getByLabelText("Email"), "ada@example.com ")
    await user.type(screen.getByLabelText("Your Message"), "Question 3 is wrong")
    await user.click(screen.getByRole("button", { name: "Submit" }))
    expect(await screen.findByText("Your message has been sent")).toBeInTheDocument()
    expect(JSON.parse(posts()[0][1]!.body as string)).toEqual({
      name: "Ada",
      email: "ada@example.com",
      message: "Question 3 is wrong",
      fax: ""
    })
  })

  it("does not send invalid values, and hides the honeypot", async () => {
    const { user, posts } = await openForm({ status: 201, body: {} })
    expect(screen.queryByRole("textbox", { name: "Leave this empty" })).not.toBeInTheDocument()
    await user.type(screen.getByLabelText("Name"), "A")
    await user.type(screen.getByLabelText("Email"), "ada@example")
    await user.type(screen.getByLabelText("Your Message"), "  ")
    await user.click(screen.getByRole("button", { name: "Submit" }))
    expect(screen.getByText("Enter a longer name")).toBeInTheDocument()
    expect(screen.getByText("You must provide a valid email address")).toBeInTheDocument()
    expect(screen.getByText("Enter a message")).toBeInTheDocument()
    expect(posts()).toHaveLength(0)
  })

  it("keeps what was typed when the server refuses it", async () => {
    const { user } = await openForm({ status: 429, body: { detail: "Too many messages" } })
    await user.type(screen.getByLabelText("Name"), "Ada")
    await user.type(screen.getByLabelText("Email"), "ada@example.com")
    await user.type(screen.getByLabelText("Your Message"), "Hello")
    await user.click(screen.getByRole("button", { name: "Submit" }))
    expect(await screen.findByText("Too many messages")).toBeInTheDocument()
    expect(screen.getByLabelText("Your Message")).toHaveValue("Hello")
  })
})
