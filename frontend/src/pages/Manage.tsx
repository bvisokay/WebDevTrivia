import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import styled from "styled-components"
import { FiEdit, FiTrash2, FiPlusSquare } from "react-icons/fi"
import { BsFillArrowDownCircleFill, BsFillArrowUpCircleFill } from "react-icons/bs"

import { api } from "../api/client"
import { downloadText, questionsToCsv } from "../lib/util"
import type { Category, Question } from "../lib/types"

import Backdrop from "../components/Backdrop/Backdrop"
import LoadingError from "../components/LoadingError"
import DeleteCategoryModal from "../components/DeleteCategoryModal/DeleteCategoryModal"
import EditCategoryModal from "../components/EditCategoryModal/EditCategoryModal"
import DeleteQuestionModal from "../components/DeleteQuestionModal/DeleteQuestionModal"
import EditQuestionModal from "../components/EditQuestionModal/EditQuestionModal"

import { Section, ListItem, SectionTitle2, QuestionCardRow, TitleArea } from "../styles/GlobalComponents"
import { BtnSmall, IconContainer } from "../styles/GlobalComponents/Button"
import { breakpoints } from "../styles/breakpoints"

const CategoryBtn = styled.button`
  border: none;
  background-color: transparent;
  color: var(--color-text-secondary);
  font-family: var(--font-primary);
  padding: 0.75rem 0.5rem;

  &:hover {
    cursor: pointer;
  }
`

const BtnContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;

  @media ${breakpoints.sm} {
    margin: 0 0 0 0.5rem;
  }

  /* New Q button */
  button {
    background-color: var(--primary);
    color: white;
    border: none;
    border-radius: var(--roundness);
    margin: 0.1rem;
    padding: 0.2rem;
    display: flex;
    justify-content: center;
    align-items: center;

    &:hover {
      cursor: pointer;
      background-color: var(--tertiary);
    }

    /* on the list items not the title area */
    svg {
      font-size: 1rem;
    }
  }

  a {
    margin-right: 0.2rem;
  }

  /* Plus and export icon */
  a svg {
    font-size: 1.25rem;
    color: var(--color-text-primary);
    margin: 0 0.1rem;

    @media ${breakpoints.sm} {
      font-size: 1.75rem;
    }

    @media ${breakpoints.md} {
      font-size: 2rem;
    }

    path {
      stroke: white;
    }
  }

  .CSVLink,
  button.CSVLink {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 4px 2px;
    padding: 4px;
    font-family: var(--font-primary);
    color: #fff;
    cursor: pointer;
    background: var(--primary);
    border: none;
    border-radius: var(--roundness);
    font-size: 0.7rem;

    @media ${breakpoints.sm} {
      font-size: 0.8rem;
      font-weight: 700;
    }
  }
`

const panelStyle = {
  backgroundColor: "var(--color-bg-tertiary)",
  padding: "1rem 1rem .5rem 1rem",
  maxWidth: "600px"
}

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

  const closeModalHandler = () => setModal(null)
  const onSaved = () => setVersion(v => v + 1)

  if (loading) return <p>Loading...</p>
  if (loadError) return <LoadingError />

  return (
    <Section>
      <Section style={panelStyle}>
        <TitleArea>
          <SectionTitle2>Categories ({categories.length})</SectionTitle2>
          <BtnContainer>
            <Link to="/manage/categories/new" aria-label="Add category" title="Add category">
              <FiPlusSquare />
            </Link>
            <IconContainer
              aria-label={isCatsMenuOpen ? "Hide categories" : "Show categories"}
              aria-expanded={isCatsMenuOpen}
              onClick={() => setIsCatsMenuOpen(prev => !prev)}
            >
              {!isCatsMenuOpen ? <BsFillArrowDownCircleFill /> : <BsFillArrowUpCircleFill />}
            </IconContainer>
          </BtnContainer>
        </TitleArea>
        {isCatsMenuOpen && (
          <ul className="categoryList">
            {categories.map(category => (
              <ListItem key={category.id}>
                <div>
                  <CategoryBtn
                    onClick={() => {
                      setCatFilter(category.id)
                      setIsCatsMenuOpen(false)
                    }}
                  >
                    {category.name} ({category.question_count})
                  </CategoryBtn>
                </div>
                <BtnContainer>
                  <button aria-label={`Rename ${category.name}`} onClick={() => setModal({ kind: "editCategory", category })}>
                    <FiEdit />
                  </button>
                  <button aria-label={`Delete ${category.name}`} onClick={() => setModal({ kind: "deleteCategory", category })}>
                    <FiTrash2 />
                  </button>
                </BtnContainer>
              </ListItem>
            ))}
          </ul>
        )}
      </Section>

      <br />

      <Section style={panelStyle}>
        <TitleArea>
          <SectionTitle2>
            Questions{" "}
            {!filterCategory ? (
              `(${questions.length})`
            ) : (
              <>
                <p>
                  Filtering - {filterCategory.name} ({visibleQuestions.length})
                </p>
                <BtnSmall onClick={() => setCatFilter(null)}>Remove Filter</BtnSmall>
              </>
            )}
          </SectionTitle2>

          <BtnContainer>
            <Link to="/manage/questions/new" aria-label="Add question" title="Add question">
              <FiPlusSquare />
            </Link>
            <button className="CSVLink" onClick={exportHandler} disabled={!visibleQuestions.length}>
              Export
            </button>
            <Link to="/manage/import" className="CSVLink">
              Import
            </Link>
          </BtnContainer>
        </TitleArea>

        {!questions.length && <p>No questions yet. Add one, or import a CSV.</p>}

        <ul className="question">
          {visibleQuestions.map(q => (
            <QuestionCardRow key={q.id}>
              <div>
                <p>
                  <strong>Q: </strong>
                  {q.question}
                </p>
                <p>
                  <strong>A: </strong>
                  {q.correct_answer}
                </p>
              </div>
              <BtnContainer>
                <button aria-label="Edit question" onClick={() => setModal({ kind: "editQuestion", question: q })}>
                  <FiEdit />
                </button>
                <button aria-label="Delete question" onClick={() => setModal({ kind: "deleteQuestion", question: q })}>
                  <FiTrash2 />
                </button>
              </BtnContainer>
            </QuestionCardRow>
          ))}
        </ul>
      </Section>

      {modal && <Backdrop closeModalHandler={closeModalHandler} />}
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
    </Section>
  )
}

export default ManagePage
