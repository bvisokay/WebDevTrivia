import { afterEach, describe, expect, it, vi } from "vitest"
import { api, ApiError, errorMessages } from "./client"
import { mockApi } from "../test/utils"

afterEach(() => vi.unstubAllGlobals())

describe("api client", () => {
  it("sends the CSRF header and JSON body on writes, not on reads", async () => {
    const fetchMock = mockApi(url => (url === "/api/categories" ? { status: 201, body: { id: 1 } } : { body: [] }))
    await api.createCategory("react")
    await api.categories()
    const postInit = fetchMock.mock.calls[0][1]!
    expect(postInit.method).toBe("POST")
    expect((postInit.headers as Record<string, string>)["X-Requested-With"]).toBe("fetch")
    expect(postInit.body).toBe(JSON.stringify({ name: "react" }))
    const getInit = fetchMock.mock.calls[1][1]!
    expect((getInit.headers as Record<string, string>)["X-Requested-With"]).toBeUndefined()
  })

  it("builds the quiz query string", async () => {
    const fetchMock = mockApi(() => ({ body: [] }))
    await api.quiz(10, 3)
    expect(fetchMock.mock.calls[0][0]).toBe("/api/quiz?amount=10&category_id=3")
  })

  it("turns FastAPI errors into readable messages", async () => {
    mockApi(() => ({
      status: 422,
      body: { detail: [{ loc: ["body", "rows", 1, "correct_answer"], msg: "Value error, Correct answer cannot match" }] }
    }))
    const err = await api.importQuestions([]).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(errorMessages(err)).toEqual(["Row 2 (correct_answer): Correct answer cannot match"])
  })

  it("handles 204 and string details", async () => {
    mockApi(url => (url.endsWith("logout") ? { status: 204 } : { status: 409, body: { detail: "Category 'css' already exists" } }))
    await expect(api.logout()).resolves.toBeUndefined()
    const err = await api.createCategory("css").catch((e: unknown) => e)
    expect(errorMessages(err)).toEqual(["Category 'css' already exists"])
    expect(errorMessages(new Error("boom"), "fallback")).toEqual(["fallback"])
  })
})
