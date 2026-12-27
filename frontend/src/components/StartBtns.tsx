import { useRef, useEffect } from "react"
import Button from "./ui/Button"

type StartBtnsProps = {
  startGameHandler: () => void
  setSettingsOpen: (arg: boolean) => void
}

const StartBtns = ({ startGameHandler, setSettingsOpen }: StartBtnsProps) => {
  const StartQuizButton = useRef<HTMLButtonElement>(null)

  // Focus on the Start Quiz Button When it is visible for better keyboard navigation
  useEffect(() => {
    if (StartQuizButton.current) {
      StartQuizButton.current.focus()
    }
  }, [])

  return (
    <section className="m-auto max-w-2xl text-center">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Ready to test your knowledge?</h1>
      <p className="mx-auto mt-5 max-w-lg text-lg text-pretty text-muted-foreground">
        Multiple-choice questions on web development and software engineering. Start a mixed round, or choose a category and length in settings.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button size="lg" ref={StartQuizButton} onClick={startGameHandler}>
          Start Quiz
        </Button>
        <Button size="lg" variant="outline" onClick={() => setSettingsOpen(true)}>
          Settings
        </Button>
      </div>
    </section>
  )
}

export default StartBtns
