import "@fontsource/bebas-neue/latin-400.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router"
import App from "./App"
import { AuthProvider } from "./auth/AuthContext"
import { initAnalytics } from "./lib/analytics"
import { GlobalContextProvider } from "./store/GlobalContext"
import { GlobalStyles } from "./styles/globalstyles"

initAnalytics()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <GlobalContextProvider>
          <GlobalStyles />
          <App />
        </GlobalContextProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
