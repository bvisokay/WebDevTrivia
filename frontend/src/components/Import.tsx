import { useRef, useState } from "react"
import { useNavigate } from "react-router"
import { api, errorMessages } from "../api/client"
import { CSV_COLUMNS, LIMITS, parseQuestionsCsv } from "../lib/util"
import { useFlash } from "../store/GlobalContext"
import Button from "./ui/Button"
import Card from "./ui/Card"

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
    <Card className="p-5 sm:p-6">
      <div className="space-y-3">
        <p>Uploading questions via a CSV file (the same format as Export) is supported, up to {LIMITS.importRows} at a time.</p>
        <p>Categories that don&apos;t exist yet are created. Questions already in a category are skipped. If any row is invalid, nothing is imported.</p>
        <p>To ensure a successful import, please have the following column headings:</p>
        <ul className="flex flex-wrap gap-2">
          {CSV_COLUMNS.map(c => (
            <li key={c} className="rounded-md bg-muted px-2 py-1 font-mono text-sm">
              {c}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          disabled={uploading}
          type="file"
          accept=".csv,text/csv"
          ref={inputRef}
          aria-label="CSV file"
          className="min-w-0 flex-1 basis-64 cursor-pointer rounded-lg border border-input text-sm file:mr-3 file:h-10 file:cursor-pointer file:border-0 file:bg-muted file:px-4 file:font-medium file:text-foreground"
        />
        <Button onClick={() => void importCsvHandler()} disabled={uploading}>
          {uploading ? "Importing..." : "Import"}
        </Button>
      </div>
      {errors.length > 0 && (
        <ul aria-label="Import errors" className="mt-5 max-h-60 list-disc space-y-1 overflow-y-auto rounded-lg bg-danger-surface py-3 pr-4 pl-8 text-sm text-danger">
          {errors.map(e => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export default Import
