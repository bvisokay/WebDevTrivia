import { useEffect, useState } from "react"
import { api } from "../api/client"
import AddQuestionForm from "../components/AddQuestionForm/AddQuestionForm"
import LoadingError from "../components/LoadingError"
import Loading from "../components/ui/Loading"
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
  if (!categories) return <Loading />
  return <AddQuestionForm categories={categories} />
}

export default AddQuestion
