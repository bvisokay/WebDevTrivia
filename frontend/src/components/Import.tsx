import { useRef, useState } from "react"
import { useNavigate } from "react-router"
import styled from "styled-components"
import { api, errorMessages } from "../api/client"
import { CSV_COLUMNS, LIMITS, parseQuestionsCsv } from "../lib/util"
import { useFlash } from "../store/GlobalContext"
import { BtnPrimary } from "../styles/GlobalComponents/Button"
import { breakpoints } from "../styles/breakpoints"

const ImportContainer = styled.div`
  color: var(--color-text-secondary);
  background-color: var(--color-bg-tertiary);
  border-radius: var(--roundness);
  margin: 3rem 1rem;
  padding: 1rem;
  box-shadow: var(--box-shadow);
  max-width: var(--wrapper-width);
  border: var(--border-width) solid var(--primary);
  font-size: var(--font-size-sm);

  li {
    margin-left: 2rem;
    padding: 0.1rem;
    list-style-type: circle;
  }

  li:first-child {
    margin-top: 1rem;
  }

  input {
    cursor: pointer;
    border: var(--border-width) solid var(--primary);
    box-shadow: var(--box-shadow);
    border-radius: var(--roundness);
    font-size: 0.675rem;
    padding: 0.5rem;
    margin: 1rem 0.25rem 1rem 0.25rem;

    @media ${breakpoints.sm} {
      font-size: 0.9rem;
    }
  }

`

const ErrorList = styled.ul`
  color: var(--red);
  max-height: 12rem;
  overflow-y: auto;
  li {
    list-style-type: disc;
  }
`

const Import = () => {
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const flash = useFlash()
  const navigate = useNavigate()

  const importCsvHandler = async () => {
    const file = inputRef.current?.files?.[0]
    if (!file) {
      flash("Please select a file to import")
      return
    }
    setErrors([])
    setUploading(true)
    try {
      const { rows, errors: parseErrors } = parseQuestionsCsv(await file.text())
      if (parseErrors.length) {
        setErrors(parseErrors)
        flash("Problem with the uploaded data")
        return
      }
      const result = await api.importQuestions(rows)
      const created = result.categories_created.length ? ` (new categories: ${result.categories_created.join(", ")})` : ""
      const skipped = result.skipped ? `, skipped ${result.skipped} already present` : ""
      flash(`Imported ${result.imported} questions${skipped}${created}`)
      void navigate("/manage")
    } catch (err) {
      setErrors(errorMessages(err, "Import was not successful"))
      flash("Import was not successful")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <ImportContainer>
      <h2>Import Questions</h2>
      <p>Uploading questions via a CSV file (the same format as Export) is supported, up to {LIMITS.importRows} at a time.</p>
      <p>Categories that don&apos;t exist yet are created. Questions already in a category are skipped. If any row is invalid, nothing is imported.</p>
      <ul>
        To ensure a successful import, please have the following column headings:
        {CSV_COLUMNS.map(c => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <input disabled={uploading} type="file" accept=".csv,text/csv" ref={inputRef} aria-label="CSV file" />
      <BtnPrimary onClick={() => void importCsvHandler()} disabled={uploading}>
        {uploading ? "Importing..." : "Import"}
      </BtnPrimary>
      {errors.length > 0 && (
        <ErrorList aria-label="Import errors">
          {errors.map(e => (
            <li key={e}>{e}</li>
          ))}
        </ErrorList>
      )}
    </ImportContainer>
  )
}

export default Import
