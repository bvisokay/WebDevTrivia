import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import { FiChevronDown, FiDownload, FiEdit2, FiPlus, FiTrash2, FiUpload } from "react-icons/fi"

import { api } from "../api/client"
import { downloadText, questionsToCsv } from "../lib/util"
import type { Category, Question } from "../lib/types"

import LoadingError from "../components/LoadingError"
import DeleteCategoryModal from "../components/DeleteCategoryModal/DeleteCategoryModal"
import EditCategoryModal from "../components/EditCategoryModal/EditCategoryModal"
import DeleteQuestionModal from "../components/DeleteQuestionModal/DeleteQuestionModal"
import EditQuestionModal from "../components/EditQuestionModal/EditQuestionModal"

import Button from "../components/ui/Button"
import Card from "../components/ui/Card"
import Loading from "../components/ui/Loading"
import PageHeader from "../components/ui/PageHeader"
import { buttonClass, cn } from "../lib/ui"

const filterClass = (active: boolean) =>
  cn("flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted", active && "bg-accent font-medium")

type ModalState =
  | { kind: "editCategory"; category: Category }
  | { kind: "deleteCategory"; category: Category }
  | { kind: "editQuestion"; question: Question }
  | { kind: "deleteQuestion"; question: Question }
  | null

const ManagePage = () => {
  const [categories, setCategories] = useState<Category[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [isCatsMenuOpen, setIsCatsMenuOpen] = useState(false)
  const [catFilter, setCatFilter] = useState<number | null>(null)
  const [modal, setModal] = useState<ModalState>(null)

  // bump to refetch after any change
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.categories(), api.questions()])
      .then(([cats, qs]) => {
        if (cancelled) return
        setCategories(cats)
        setQuestions(qs)
        setLoadError(false)
        // drop the filter if its category disappeared
        setCatFilter(f => (f !== null && !cats.some(c => c.id === f) ? null : f))
      })
      .catch(() => !cancelled && setLoadError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [version])

  const filterCategory = categories.find(c => c.id === catFilter)
  const visibleQuestions = useMemo(
    () => (catFilter === null ? questions : questions.filter(q => q.category_id === catFilter)),
    [questions, catFilter]
  )

  const exportHandler = () => {
    const name = filterCategory ? `questions-${filterCategory.name}.csv` : "questions.csv"
    downloadText(name, questionsToCsv(visibleQuestions))
  }

  const selectFilter = (id: number | null) => {
    setCatFilter(id)
    setIsCatsMenuOpen(false)
  }

  const closeModalHandler = () => setModal(null)
  const onSaved = () => setVersion(v => v + 1)

  if (loading) return <Loading />
  if (loadError) return <LoadingError />

  return (
    <>
      <PageHeader title="Manage" />
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Card className="p-4">
          <div className="flex items-center gap-1">
            <h2 className="mr-auto font-semibold">Categories ({categories.length})</h2>
            <Link to="/manage/categories/new" className={buttonClass({ variant: "ghost", size: "icon" })} aria-label="Add category" title="Add category">
              <FiPlus aria-hidden />
            </Link>
            {/* The list is always visible on large screens */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={isCatsMenuOpen ? "Hide categories" : "Show categories"}
              aria-expanded={isCatsMenuOpen}
              onClick={() => setIsCatsMenuOpen(prev => !prev)}
            >
              <FiChevronDown aria-hidden className={cn("transition-transform", isCatsMenuOpen && "rotate-180")} />
            </Button>
          </div>
          <ul className={cn("mt-3 space-y-1 lg:block", !isCatsMenuOpen && "hidden")}>
            <li className="flex">
              <button type="button" aria-pressed={catFilter === null} className={filterClass(catFilter === null)} onClick={() => selectFilter(null)}>
                All questions
                <span className="text-muted-foreground tabular-nums">{questions.length}</span>
              </button>
            </li>
            {categories.map(category => (
              <li key={category.id} className="flex items-center">
                <button
                  type="button"
                  aria-pressed={catFilter === category.id}
                  className={filterClass(catFilter === category.id)}
                  onClick={() => selectFilter(category.id)}
                >
                  <span className="min-w-0 break-words">{category.name}</span>
                  <span className="text-muted-foreground tabular-nums">{category.question_count}</span>
                </button>
                <Button variant="ghost" size="icon" aria-label={`Rename ${category.name}`} onClick={() => setModal({ kind: "editCategory", category })}>
                  <FiEdit2 aria-hidden />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Delete ${category.name}`} onClick={() => setModal({ kind: "deleteCategory", category })}>
                  <FiTrash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b p-4">
            <div className="mr-auto flex flex-wrap items-center gap-x-3">
              <h2 className="font-semibold">
                {filterCategory ? filterCategory.name : "Questions"} ({visibleQuestions.length})
              </h2>
              {filterCategory && (
                <Button variant="ghost" size="sm" onClick={() => setCatFilter(null)}>
                  Remove Filter
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/manage/import" className={buttonClass({ variant: "outline", size: "sm" })}>
                <FiUpload aria-hidden /> Import
              </Link>
              <Button variant="outline" size="sm" onClick={exportHandler} disabled={!visibleQuestions.length}>
                <FiDownload aria-hidden /> Export
              </Button>
              <Link to="/manage/questions/new" className={buttonClass({ size: "sm" })}>
                <FiPlus aria-hidden /> Add question
              </Link>
            </div>
          </div>

          {!visibleQuestions.length && (
            <p className="p-8 text-center text-muted-foreground">
              {questions.length ? "No questions in this category yet." : "No questions yet. Add one, or import a CSV."}
            </p>
          )}

          <ul className="divide-y">
            {visibleQuestions.map(q => (
              <li key={q.id} className="flex items-start gap-2 p-4">
                <div className="min-w-0 flex-1 break-words">
                  <p className="font-medium">{q.question}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="sr-only">Answer: </span>
                    {q.correct_answer}
                  </p>
                  {!filterCategory && <p className="mt-2 inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{q.category}</p>}
                </div>
                <Button variant="ghost" size="icon" aria-label="Edit question" onClick={() => setModal({ kind: "editQuestion", question: q })}>
                  <FiEdit2 aria-hidden />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Delete question" onClick={() => setModal({ kind: "deleteQuestion", question: q })}>
                  <FiTrash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {modal?.kind === "deleteCategory" && (
        <DeleteCategoryModal tgtCategory={modal.category} closeModalHandler={closeModalHandler} onSaved={onSaved} />
      )}
      {modal?.kind === "editCategory" && (
        <EditCategoryModal tgtCategory={modal.category} closeModalHandler={closeModalHandler} onSaved={onSaved} />
      )}
      {modal?.kind === "deleteQuestion" && (
        <DeleteQuestionModal tgtQuestion={modal.question} closeModalHandler={closeModalHandler} onSaved={onSaved} />
      )}
      {modal?.kind === "editQuestion" && (
        <EditQuestionModal tgtQuestion={modal.question} categories={categories} closeModalHandler={closeModalHandler} onSaved={onSaved} />
      )}
    </>
  )
}

export default ManagePage
