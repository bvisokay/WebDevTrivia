import { Link } from "react-router"

const LINKS = [
  { to: "/about", label: "About" },
  { to: "/help", label: "Help" },
  { to: "/support", label: "Contact support" }
]

const Footer = () => {
  return (
    <footer className="border-t">
      <nav aria-label="Footer" className="mx-auto flex max-w-5xl gap-6 px-4 py-5 text-sm text-muted-foreground sm:px-6">
        {LINKS.map(({ to, label }) => (
          <Link key={to} to={to} className="hover:text-foreground hover:underline">
            {label}
          </Link>
        ))}
      </nav>
    </footer>
  )
}

export default Footer
