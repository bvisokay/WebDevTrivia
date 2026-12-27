import { useState, type ReactNode } from "react"
import { useAppState } from "../store/GlobalContext"
import { cn } from "../lib/ui"
import Card from "./ui/Card"

const PASS_VIDEOS = ["/pass-jep.mp4", "/pass-rocky.mp4"]
const FAIL_VIDEO = "/fail-pigs.mp4"
const PASS_MARK = 70

type ResultsProps = {
  score: number
  /** Actions shown under the score */
  children?: ReactNode
}

const ResultsCard = ({ score, children }: ResultsProps) => {
  const appState = useAppState()
  const percentage = (score / appState.selectedTotalQs) * 100
  // pick once per mount so re-renders don't swap the video
  const [video] = useState(() =>
    percentage < PASS_MARK ? FAIL_VIDEO : PASS_VIDEOS[Math.floor(Math.random() * PASS_VIDEOS.length)]
  )
  return (
    <Card className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
      <div className="flex-1">
        <h2 className="font-medium text-muted-foreground">Results</h2>
        <p className={cn("mt-1 text-6xl font-semibold tracking-tight tabular-nums", percentage >= PASS_MARK ? "text-success" : "text-danger")}>
          {Math.round(percentage)}&#37;
        </p>
        <p className="mt-2 text-muted-foreground">
          ({score} out of {appState.selectedTotalQs})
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
