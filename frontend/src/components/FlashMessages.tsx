import { useEffect } from "react"
import { FiX } from "react-icons/fi"
import { useAppDispatch, useAppState } from "../store/GlobalContext"

const DISPLAY_MS = 5000

const FlashMessages = () => {
  const { flashMessages } = useAppState()
  const appDispatch = useAppDispatch()

  useEffect(() => {
    if (!flashMessages.length) return
    const timer = setTimeout(() => appDispatch({ type: "clearFlashMessages" }), DISPLAY_MS)
    return () => clearTimeout(timer)
  }, [flashMessages, appDispatch])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-center gap-2"
    >
      {flashMessages.map(msg => (
        <div
          key={msg.id}
          data-flash-message
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-4 rounded-lg bg-[#14212b] py-2 pr-2 pl-4 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-[#14212b]"
        >
          <span className="min-w-0 break-words">{msg.text}</span>
          <button
            type="button"
            aria-label="close message"
            className="grid size-9 shrink-0 place-items-center rounded-md hover:bg-current/15"
            onClick={() => appDispatch({ type: "removeFlashMessage", id: msg.id })}
          >
            <FiX aria-hidden />
          </button>
        </div>
      ))}
    </div>
  )
}
export default FlashMessages
