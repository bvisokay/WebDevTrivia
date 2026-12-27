import type { PropsWithChildren } from "react"
import { Navigate, useLocation } from "react-router"
import Loading from "../components/ui/Loading"
import { useAuth } from "./AuthContext"

/** Client-side route guard. The API enforces authorization independently. */
export default function RequireAdmin({ children }: PropsWithChildren) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user || user.role !== "admin") return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}
