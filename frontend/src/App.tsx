import { useEffect } from "react"
import { Route, Routes, useLocation } from "react-router"
import Layout from "./components/Layout"
import RequireAdmin from "./auth/RequireAdmin"
import { trackPageView } from "./lib/analytics"
import { SITENAME } from "./lib/site"

import Home from "./pages/Home"
import About from "./pages/About"
import Help from "./pages/Help"
import Support from "./pages/Support"
import Login from "./pages/Login"
import Manage from "./pages/Manage"
import AddQuestion from "./pages/AddQuestion"
import AddCategory from "./pages/AddCategory"
import ImportPage from "./pages/ImportPage"
import Profile from "./pages/Profile"
import NotFound from "./pages/NotFound"

const TITLES: Record<string, string> = {
  "/": SITENAME,
  "/about": `About | ${SITENAME}`,
  "/help": `Help | ${SITENAME}`,
  "/support": `Support | ${SITENAME}`,
  "/login": `Login | ${SITENAME}`,
  "/manage": `Manage | ${SITENAME}`,
  "/profile": `Dashboard | ${SITENAME}`
}

function useRouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = TITLES[pathname] ?? SITENAME
    trackPageView(pathname)
  }, [pathname])
}

const admin = (el: React.ReactNode) => <RequireAdmin>{el}</RequireAdmin>

export default function App() {
  useRouteEffects()
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/help" element={<Help />} />
        <Route path="/support" element={<Support />} />
        <Route path="/login" element={<Login />} />
        <Route path="/manage" element={admin(<Manage />)} />
        <Route path="/manage/questions/new" element={admin(<AddQuestion />)} />
        <Route path="/manage/categories/new" element={admin(<AddCategory />)} />
        <Route path="/manage/import" element={admin(<ImportPage />)} />
        <Route path="/profile" element={admin(<Profile />)} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  )
}
