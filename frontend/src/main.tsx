import "@fontsource-variable/geist"
import "./index.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router"
import App from "./App"
import { AuthProvider } from "./auth/AuthContext"
import { initAnalytics } from "./lib/analytics"
import { GlobalContextProvider } from "./store/GlobalContext"

initAnalytics()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <GlobalContextProvider>
          <App />
        </GlobalContextProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
