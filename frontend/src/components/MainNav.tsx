import { Link, useNavigate } from "react-router"
import { BiHelpCircle } from "react-icons/bi"
import { useAuth } from "../auth/AuthContext"
import ThemeToggle from "./ThemeToggle"

// styles
import styled from "styled-components"
import { breakpoints } from "../styles/breakpoints"

const NavContainer = styled.nav`
  ul {
    display: flex;
    flex-direction: column;
    padding: 0;
    align-items: center;

    @media ${breakpoints.sm} {
      flex-direction: row;
      flex-wrap: nowrap;
    }

    li {
      text-align: center;
      white-space: nowrap;
      display: block;
      width: 100%;

      @media ${breakpoints.sm} {
        flex-direction: row;
      }
    }

    a {
      display: block;
      &:hover {
        cursor: pointer;
      }
      &:visited {
        color: var(--color-text-primary);
        text-decoration: none;
      }
    }

    button.main-nav__btn {
      border: none;
      background-color: transparent;
      color: var(--color-text-primary);
      font-family: var(--font-primary);
      font-size: 1rem;
      margin: 0;

      &:hover {
        cursor: pointer;
      }
    }

    li,
    li > a,
    button.main-nav__btn {
      padding: 0.25rem 0.5rem;
      color: var(--color-text-primary);
    }
  }
`

const NavIconContainer = styled.div`
  display: flex;
  padding: 0.5rem 0;

  @media ${breakpoints.sm} {
    padding: 0;
  }

  .link-icon {
    padding: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    color: var(--text-color);
    cursor: pointer;
    font-size: 1.6rem;
    margin: 0;
    position: relative;
    text-align: center;
    text-transform: uppercase;
    white-space: nowrap;

    @media ${breakpoints.sm} {
    }

    @media ${breakpoints.md} {
    }

    &:focus {
      outline-offset: 2px;
    }
    &:focus:not(:focus-visible) {
      outline: none;
    }
  }
`

const MainNav = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  async function logoutHandler() {
    await logout()
    void navigate("/")
  }

  return (
    <NavContainer>
      <ul>
        {user && (
          <>
            <li>
              <Link to="/manage">Manage</Link>
            </li>
            <li>
              <Link to="/profile">Dashboard</Link>
            </li>
            <li>
              <button className="main-nav__btn" onClick={() => void logoutHandler()}>
                Logout
              </button>
            </li>
          </>
        )}

        <NavIconContainer>
          <ThemeToggle />
          <Link to="/support" className="link-icon" aria-label="Support" title="Support">
            <BiHelpCircle />
          </Link>
        </NavIconContainer>
      </ul>
    </NavContainer>
  )
}

export default MainNav
