import { Link } from "react-router"
import { useAppDispatch } from "../store/GlobalContext"
import { SITENAME } from "../lib/site"
import Container, { HeaderContainer } from "./HeaderStyles"
import MainNav from "./MainNav"

const Header = () => {
  const appDispatch = useAppDispatch()

  return (
    <HeaderContainer>
      <Container>
        <Link to="/" className="logoText" onClick={() => appDispatch({ type: "gameReset" })}>
          {SITENAME}
        </Link>
        <MainNav />
      </Container>
    </HeaderContainer>
  )
}

export default Header
