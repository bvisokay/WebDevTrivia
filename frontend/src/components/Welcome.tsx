import { Link } from "react-router"
import { buttonClass } from "../lib/ui"

export default function Welcome() {
  return (
    <section className="m-auto max-w-xl text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">For the Love of Trivia</h1>
      <p className="mt-5 text-lg text-pretty text-muted-foreground">
        Time to put your knowledge to the test. This site was created out of passion for the topics and the love of trivia.
      </p>
      <p className="mt-3 text-lg font-medium">Good Luck and have fun!</p>
      <Link to="/" className={buttonClass({ size: "lg" }, "mt-8")}>
        Play
      </Link>
    </section>
  )
}
