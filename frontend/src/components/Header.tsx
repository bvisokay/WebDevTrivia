import { Link } from "react-router"
import { useAppDispatch } from "../store/GlobalContext"
import { SITENAME } from "../lib/site"
import MainNav from "./MainNav"

const Header = () => {
  const appDispatch = useAppDispatch()

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 px-4 py-3 sm:px-6">
        <Link to="/" className="mr-auto text-lg font-semibold tracking-tight" onClick={() => appDispatch({ type: "gameReset" })}>
          {SITENAME}
        </Link>
        <MainNav />
      </div>
    </header>
  )
}

export default Header
