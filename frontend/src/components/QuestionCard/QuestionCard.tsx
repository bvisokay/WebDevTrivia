import { useEffect, useRef } from "react"
import type { AnswerObject } from "../../lib/types"
import { Wrapper, ProgressBar, ButtonWrapper, QuestionText } from "./QuestionCardStyles"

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
    <Wrapper>
      <h2>Score: {score}</h2>
      <br />
      <ProgressBar $percentComplete={percentComplete} />
      <h2>
        Question: {questionNr} / {totalQuestions}
      </h2>
      {/* Rendered as text, never as HTML */}
      <QuestionText>{question}</QuestionText>
      <div>
        {answers.map((answer, index) => (
          <ButtonWrapper $correct={userAnswer?.correctAnswer === answer} $userClicked={userAnswer?.answer === answer} key={answer}>
            <button ref={index === 0 ? firstAnswerRef : undefined} disabled={!!userAnswer} value={answer} onClick={callback}>
              <span>{answer}</span>
            </button>
          </ButtonWrapper>
        ))}
      </div>
    </Wrapper>
  )
}

export default QuestionCard
