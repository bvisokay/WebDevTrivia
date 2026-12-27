import { useEffect, useRef } from "react"
import { FiCheck, FiX } from "react-icons/fi"
import type { AnswerObject } from "../../lib/types"
import { cn } from "../../lib/ui"
import Card from "../ui/Card"

export type QuestionCardProps = {
  score: number
  question: string
  answers: string[]
  callback: (e: React.MouseEvent<HTMLButtonElement>) => void
  userAnswer: AnswerObject | undefined
  questionNr: number
  totalQuestions: number
}

const QuestionCard = ({ score, question, answers, callback, userAnswer, questionNr, totalQuestions }: QuestionCardProps) => {
  const firstAnswerRef = useRef<HTMLButtonElement>(null)
  const percentComplete = (questionNr / totalQuestions) * 100

  // Focus the first answer whenever a new question is shown (keyboard navigation)
  useEffect(() => {
    firstAnswerRef.current?.focus()
  }, [answers])

  return (
    <Card className="p-5 sm:p-8">
      <div className="flex justify-between text-sm font-medium text-muted-foreground tabular-nums">
        <p>
          Question: {questionNr} / {totalQuestions}
        </p>
        <p>Score: {score}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percentComplete}%` }} />
      </div>

      {/* Rendered as text, never as HTML */}
      <h2 className="mt-7 mb-6 text-xl leading-snug font-semibold break-words sm:text-2xl">{question}</h2>

      <div className="grid gap-3">
        {answers.map((answer, index) => {
          const isCorrect = userAnswer?.correctAnswer === answer
          const isWrongPick = !isCorrect && userAnswer?.answer === answer
          return (
            <button
              key={answer}
              type="button"
              ref={index === 0 ? firstAnswerRef : undefined}
              disabled={!!userAnswer}
              value={answer}
              onClick={callback}
              className={cn(
                "flex min-h-13 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                !userAnswer && "border-input hover:border-primary hover:bg-accent",
                isCorrect && "border-success bg-success-surface",
                isWrongPick && "border-danger bg-danger-surface",
                userAnswer && !isCorrect && !isWrongPick && "text-muted-foreground"
              )}
            >
              <span className="min-w-0 flex-1 break-words">{answer}</span>
              {isCorrect && <FiCheck aria-hidden className="shrink-0 text-xl text-success" />}
              {isWrongPick && <FiX aria-hidden className="shrink-0 text-xl text-danger" />}
            </button>
          )
        })}
      </div>

      {/* Always mounted so screen readers announce the change */}
      <p role="status" className={cn("mt-5 min-h-6 font-medium", userAnswer?.correct ? "text-success" : "text-danger")}>
        {userAnswer && (userAnswer.correct ? "Correct" : `Incorrect. The answer is: ${userAnswer.correctAnswer}`)}
      </p>
    </Card>
  )
}

export default QuestionCard
