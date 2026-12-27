import { Link } from "react-router"
import { linkClass } from "../lib/ui"

const NotFoundPage = () => {
  return (
    <section className="m-auto text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Not Found</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Head back to the{" "}
        <Link to="/" className={linkClass}>
          homepage
        </Link>{" "}
        for a fresh start.
      </p>
    </section>
  )
}
export default NotFoundPage
