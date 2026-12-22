import { useEffect, useRef, useState } from "react"
import { api } from "../api/client"
import { shuffleArray } from "../lib/util"
import { defaultTotalQuestions, useAppDispatch, useAppState } from "../store/GlobalContext"

import StartBtns from "../components/StartBtns"
import ResultsCard from "../components/ResultsCard"
import LoadingError from "../components/LoadingError"
import QuestionCard from "../components/QuestionCard/QuestionCard"
import OptionsModal from "../components/OptionsModal/OptionsModal"
import { BtnPrimary, ResetBtn } from "../styles/GlobalComponents/Button"
import type { AnswerObject, QuestionsState } from "../lib/types"

const Home = () => {
  const [loading, setLoading] = useState(false)
  const [questions, setQuestions] = useState<QuestionsState[]>([])
  const [number, setNumber] = useState(0)
  const [userAnswers, setUserAnswers] = useState<AnswerObject[]>([])
  const [score, setScore] = useState(0)
  const [loadingError, setLoadingError] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const nextQuestionBtnRef = useRef<HTMLButtonElement>(null)

  const appDispatch = useAppDispatch()
  const appState = useAppState()

  const startGameHandler = async () => {
    setLoadingError(false)
    setLoading(true)
    setQuestions([])
    appDispatch({ type: "gameOver", value: false })
    try {
      const fetched = await api.quiz(appState.selectedTotalQs, appState.selectedCategoryId ?? undefined)
      if (fetched.length === 0) {
        appDispatch({ type: "flashMessage", value: "No Questions for that category" })
        appDispatch({ type: "gameReset" })
        return
      }
      if (fetched.length < appState.selectedTotalQs) {
        appDispatch({ type: "setSelectedTotalQs", value: fetched.length })
        appDispatch({ type: "flashMessage", value: "As many Qs as possible" })
      }
      setQuestions(fetched.map(q => ({ ...q, answers: shuffleArray([...q.incorrect_answers, q.correct_answer]) })))
      setScore(0)
      setUserAnswers([])
      setNumber(0)
    } catch {
      setLoadingError(true)
      appDispatch({ type: "gameReset" })
    } finally {
      setLoading(false)
    }
  }

  const checkAnswer = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (appState.gameOver) return
    const answer = e.currentTarget.value
    const current = questions[number]
    const correct = current.correct_answer === answer
    if (correct) setScore(prev => prev + 1)
    setUserAnswers(prev => [...prev, { question: current.question, answer, correct, correctAnswer: current.correct_answer }])
  }

  // Focus the Next Question button when it appears, for keyboard navigation
  useEffect(() => {
    nextQuestionBtnRef.current?.focus()
  }, [userAnswers])

  const nextQuestion = () => {
    const next = number + 1
    if (next === appState.selectedTotalQs) {
      appDispatch({ type: "gameReset" })
    } else {
      setNumber(next)
    }
  }

  const saveSettingsHandler = (event: React.FormEvent) => {
    event.preventDefault()
    setSettingsOpen(false)
    void startGameHandler()
  }

  const closeSettingsHandler = () => {
    setSettingsOpen(false)
    appDispatch({ type: "gameOver", value: true })
    // reset defaults if cancel is hit
    appDispatch({ type: "setSelectedTotalQs", value: defaultTotalQuestions })
    appDispatch({ type: "setSelectedCategory", value: null })
  }

  const resetBtnHandler = () => {
    appDispatch({ type: "gameReset" })
    setQuestions([])
  }

  const playing = !appState.gameOver && !loading && questions.length > 0
  const finished = playing && userAnswers.length === appState.selectedTotalQs

  return (
    <>
      {appState.gameOver && !loading && <StartBtns startGameHandler={() => void startGameHandler()} setSettingsOpen={setSettingsOpen} />}

      {playing && !finished && <ResetBtn onClick={resetBtnHandler}>Reset</ResetBtn>}

      {finished && (
        <ResetBtn autoFocus onClick={resetBtnHandler}>
          Home
        </ResetBtn>
      )}

      {finished && <ResultsCard score={score} />}

      {loadingError && <LoadingError />}

      {loading && <h2>Loading Questions...</h2>}

      {playing && (
        <QuestionCard
          score={score}
          questionNr={number + 1}
          totalQuestions={appState.selectedTotalQs}
          question={questions[number].question}
          answers={questions[number].answers}
          userAnswer={userAnswers[number]}
          callback={checkAnswer}
        />
      )}

      {playing && userAnswers.length === number + 1 && number !== appState.selectedTotalQs - 1 && (
        <BtnPrimary ref={nextQuestionBtnRef} onClick={nextQuestion}>
          Next Question
        </BtnPrimary>
      )}

      {settingsOpen && <OptionsModal saveSettingsHandler={saveSettingsHandler} closeSettingsHandler={closeSettingsHandler} />}
    </>
  )
}

export default Home
