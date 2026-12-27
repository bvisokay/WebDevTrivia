import { Navigate, useLocation } from "react-router"
import { useAuth } from "../auth/AuthContext"
import AuthForm from "../components/AuthForm/AuthForm"
import Loading from "../components/ui/Loading"

const LoginPage = () => {
  const { user, loading } = useAuth()
  const location = useLocation()
  // RequireAdmin passes the page the user was trying to reach
  const from = (location.state as { from?: string } | null)?.from ?? "/manage"
  if (loading) return <Loading />
  if (user) return <Navigate to={from} replace />
  return <AuthForm />
}

export default LoginPage
