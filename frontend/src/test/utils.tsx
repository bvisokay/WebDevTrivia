import { render } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { vi } from "vitest"
import App from "../App"
import { AuthProvider } from "../auth/AuthContext"
import { GlobalContextProvider } from "../store/GlobalContext"

type Handler = (url: string, init: RequestInit) => { status?: number; body?: unknown } | undefined

/** Stub fetch with a simple router: return {status, body} or undefined for 404. */
export function mockApi(handler: Handler) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === "string" ? input : input.toString()
    const res = handler(url, init) ?? { status: 404, body: { detail: "Not Found" } }
    const status = res.status ?? 200
    return new Response(status === 204 ? null : JSON.stringify(res.body ?? null), {
      status,
      headers: { "Content-Type": "application/json" }
    })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

export function renderApp(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <GlobalContextProvider>
          <App />
        </GlobalContextProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}
