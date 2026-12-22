import { useEffect } from "react"
import styled from "styled-components"
import { FaWindowClose } from "react-icons/fa"
import { useAppDispatch, useAppState } from "../store/GlobalContext"

const FlashMessageContainer = styled.div`
  width: 80%;
  max-width: 450px;
  border-radius: var(--roundness);
  position: absolute;
  display: block;
  margin: 0 auto;
  left: 50%;
  transform: translateX(-50%);
  top: 160px;
  z-index: 999;
`

const FlashMessageBox = styled.div`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 999;
  background-color: var(--msg-bg-color);
  border: var(--border-width) solid var(--primary);
  border-radius: var(--roundness);
  margin: 0.5rem 0;
  padding: 1rem 1rem;
  color: var(--msg-color);
  font-weight: bold;

  button {
    margin: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    border: var(--border-width) solid transparent;
    border-radius: var(--roundness);
    background-color: transparent;
    color: white;
    font-size: 0.7rem;
    padding: 0 0.15rem;
    font-weight: 700;
    svg {
      font-size: 1.5rem;
      fill: var(--msg-color);
    }
    &:hover {
      cursor: pointer;
    }
    &:focus {
      outline: var(--border-width) solid var(--msg-color);
      border-radius: var(--roundness);
    }
  }
`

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
    <FlashMessageContainer role="status" aria-live="polite">
      {flashMessages.map(msg => (
        <FlashMessageBox key={msg.id}>
          <span>{msg.text}</span>
          <button aria-label="close message" onClick={() => appDispatch({ type: "removeFlashMessage", id: msg.id })}>
            <FaWindowClose />
          </button>
        </FlashMessageBox>
      ))}
    </FlashMessageContainer>
  )
}
export default FlashMessages
