import { useState } from "react"
import styled from "styled-components"
import { useAppState } from "../store/GlobalContext"

const PASS_VIDEOS = ["/pass-jep.mp4", "/pass-rocky.mp4"]
const FAIL_VIDEO = "/fail-pigs.mp4"
const PASS_MARK = 70

const Wrapper = styled.div<Percentage>`
  width: 80%;
  max-width: 450px;
  overflow: hidden;
  background-color: var(--color-bg-primary);
  border-radius: var(--roundness);
  border: var(--border-width) solid ${props => (props.$percentage >= PASS_MARK ? "var(--green)" : "var(--red)")};
  padding: 20px;
  box-shadow: var(--box-shadow);
  text-align: center;
  margin: 2rem auto;

  h2,
  h3,
  .percentage {
    font-family: var(--font-secondary);
    margin: 0;
    padding: 1rem;
    line-height: 1;
    color: var(--color-text-primary);
    font-size: 2rem;
    text-align: center;
  }

  h3 {
    font-family: monospace, sans-serif;
    font-size: 1rem;
    padding: 0.25rem;
  }

  .percentage {
    color: ${props => (props.$percentage >= PASS_MARK ? "var(--green)" : "var(--red)")};
  }
`

const GifWrapper = styled.div`
  margin: 0;
  width: 100%;

  video {
    display: block;
    max-width: 140px;
    margin: 1rem auto;
    padding: -2px;
    border-radius: var(--roundness);
    box-shadow: var(--box-shadow);
  }
`

type ResultsProps = {
  score: number
}

type Percentage = {
  $percentage: number
}

const ResultsCard = ({ score }: ResultsProps) => {
  const appState = useAppState()
  const percentage = (score / appState.selectedTotalQs) * 100
  // pick once per mount so re-renders don't swap the video
  const [video] = useState(() =>
    percentage < PASS_MARK ? FAIL_VIDEO : PASS_VIDEOS[Math.floor(Math.random() * PASS_VIDEOS.length)]
  )
  return (
    <Wrapper $percentage={percentage}>
      <h2>
        RESULTS:<span className="percentage">{Math.round(percentage)}&#37;</span>
      </h2>
      <h3>
        ({score} out of {appState.selectedTotalQs})
      </h3>

      <GifWrapper>
        <video autoPlay loop playsInline>
          <source src={video} />
        </video>
      </GifWrapper>
    </Wrapper>
  )
}

export default ResultsCard
