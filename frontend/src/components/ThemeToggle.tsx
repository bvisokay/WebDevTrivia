import { useState, useEffect } from "react"
import { FiMoon, FiSun } from "react-icons/fi"
import Button from "./ui/Button"

const ThemeToggle = () => {
  const [activeTheme, setActiveTheme] = useState(document.body.dataset.theme || "")
  const inactiveTheme = activeTheme === "light" ? "dark" : "light"

  useEffect(() => {
    document.body.dataset.theme = activeTheme
    window.localStorage.setItem("theme", activeTheme)
  }, [activeTheme])

  return (
    <Button variant="ghost" size="icon" aria-label={`Change to ${inactiveTheme} mode`} title={`Change to ${inactiveTheme} mode`} onClick={() => setActiveTheme(inactiveTheme)}>
      {activeTheme === "dark" ? <FiSun aria-hidden /> : <FiMoon aria-hidden />}
    </Button>
  )
}

export default ThemeToggle
