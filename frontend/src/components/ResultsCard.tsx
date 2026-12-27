import { useState, type ReactNode } from "react"
import { useAppState } from "../store/GlobalContext"
import type { AnswerObject } from "../lib/types"
import { cn } from "../lib/ui"
import Confetti from "./Confetti"
import Card from "./ui/Card"

const PASS_VIDEOS = ["/pass-jep.mp4", "/pass-rocky.mp4"]
const FAIL_VIDEO = "/fail-pigs.mp4"
const PASS_MARK = 70

type ResultsProps = {
  score: number
  /** Its verdict is repeated here because the question itself can be below the fold */
  lastAnswer: AnswerObject
  /** Actions shown under the score */
  children?: ReactNode
}

const ResultsCard = ({ score, lastAnswer, children }: ResultsProps) => {
  const appState = useAppState()
  const percentage = (score / appState.selectedTotalQs) * 100
  const passed = percentage >= PASS_MARK
  // pick once per mount so re-renders don't swap the video
  const [video] = useState(() =>
    passed ? PASS_VIDEOS[Math.floor(Math.random() * PASS_VIDEOS.length)] : FAIL_VIDEO
  )
  return (
    <Card className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
      {passed && <Confetti />}
      <div className="min-w-0 flex-1">
        <h2 className="font-medium text-muted-foreground">Results</h2>
        <p className={cn("mt-1 text-6xl font-semibold tracking-tight tabular-nums", passed ? "text-success" : "text-danger")}>
          {Math.round(percentage)}&#37;
        </p>
        <p className="mt-2 text-muted-foreground">
          ({score} out of {appState.selectedTotalQs})
        </p>
        <p className="mt-3 break-words">
          Last question:{" "}
          <span className={cn("font-medium", lastAnswer.correct ? "text-success" : "text-danger")}>
            {lastAnswer.correct ? "Correct" : "Incorrect"}
          </span>
          {!lastAnswer.correct && <>. The answer is: {lastAnswer.correctAnswer}</>}
        </p>
        {children && <div className="mt-6">{children}</div>}
      </div>
      <video autoPlay loop playsInline className="w-40 rounded-lg">
        <source src={video} />
      </video>
    </Card>
  )
}

export default ResultsCard
