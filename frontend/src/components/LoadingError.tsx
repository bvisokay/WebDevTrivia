import { FiAlertCircle } from "react-icons/fi"

const LoadingError = () => {
  return (
    <div role="alert" className="mx-auto flex w-full max-w-xl items-center gap-3 rounded-xl border border-danger bg-danger-surface p-4 text-danger">
      <FiAlertCircle aria-hidden className="shrink-0 text-lg" />
      <p>Sorry there was an error. Please try again later...</p>
    </div>
  )
}

export default LoadingError
