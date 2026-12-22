import { useEffect, useState } from "react"
import { api } from "../api/client"
import AddQuestionForm from "../components/AddQuestionForm/AddQuestionForm"
import LoadingError from "../components/LoadingError"
import type { Category } from "../lib/types"

const AddQuestion = () => {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    api
      .categories()
      .then(setCategories)
      .catch(() => setError(true))
  }, [])

  if (error) return <LoadingError />
  if (!categories) return <p>Loading...</p>
  return <AddQuestionForm categories={categories} />
}

export default AddQuestion
