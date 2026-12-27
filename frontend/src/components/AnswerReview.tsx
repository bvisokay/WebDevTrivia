import { FiCheck, FiX } from "react-icons/fi"
import type { AnswerObject } from "../lib/types"
import Card from "./ui/Card"

type AnswerReviewProps = {
  /** In the order they were asked, starting from question 1 */
  answers: AnswerObject[]
}

/** Each question with the answer picked and, if that was wrong, the correct one. */
const AnswerReview = ({ answers }: AnswerReviewProps) => (
  <section aria-labelledby="answer-review-heading">
    <h2 id="answer-review-heading" className="mb-3 text-lg font-semibold">
      Earlier questions
    </h2>
    <Card>
      <ol className="divide-y">
        {answers.map(({ question, answer, correct, correctAnswer }, index) => (
          <li key={index} className="flex gap-3 p-4 sm:px-6">
            {correct ? (
              <FiCheck aria-hidden className="mt-0.5 shrink-0 text-xl text-success" />
            ) : (
              <FiX aria-hidden className="mt-0.5 shrink-0 text-xl text-danger" />
            )}
            <div className="min-w-0 flex-1 break-words">
              <h3 className="font-medium">
                {index + 1}. {question}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Your answer: <span className={correct ? "text-success" : "text-danger"}>{answer}</span> ({correct ? "correct" : "incorrect"})
              </p>
              {!correct && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Correct answer: <span className="text-success">{correctAnswer}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  </section>
)

export default AnswerReview
