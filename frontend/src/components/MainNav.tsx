import { Link, NavLink, useNavigate } from "react-router"
import { FiHelpCircle } from "react-icons/fi"
import { useAuth } from "../auth/AuthContext"
import { buttonClass, cn } from "../lib/ui"
import Button from "./ui/Button"
import ThemeToggle from "./ThemeToggle"

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  buttonClass({ variant: "ghost", size: "sm" }, cn(isActive && "bg-muted"))

const MainNav = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  async function logoutHandler() {
    await logout()
    void navigate("/")
  }

  return (
    <>
      {user && (
        // On small screens the admin links take their own row under the site name
        <nav aria-label="Admin" className="order-last -mx-3 mt-2 flex w-full gap-1 sm:order-none sm:mx-0 sm:mt-0 sm:w-auto">
          <NavLink to="/manage" className={navLinkClass}>
            Manage
          </NavLink>
          <NavLink to="/profile" className={navLinkClass}>
            Dashboard
          </NavLink>
          <Button variant="ghost" size="sm" onClick={() => void logoutHandler()}>
            Logout
          </Button>
        </nav>
      )}
      <div className="flex gap-1">
        <ThemeToggle />
        <Link to="/support" className={buttonClass({ variant: "ghost", size: "icon" })} aria-label="Support" title="Support">
          <FiHelpCircle aria-hidden />
        </Link>
      </div>
    </>
  )
}

export default MainNav
