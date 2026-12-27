import { useState, type PropsWithChildren } from "react"
import * as RadixDialog from "@radix-ui/react-dialog"
import { FiX } from "react-icons/fi"
import { buttonClass } from "../../lib/ui"

type DialogProps = PropsWithChildren<{
  title: string
  /** Use "alertdialog" for confirmations */
  role?: "dialog" | "alertdialog"
  onClose: () => void
}>

/** Modal dialog, open for as long as it is mounted. Escape, the close button and a click outside all call onClose. */
const Dialog = ({ title, role = "dialog", onClose, children }: DialogProps) => {
  // Read during the first render, before focus moves into the dialog, so it can go back on close
  const [opener] = useState(() => document.activeElement)

  return (
    <RadixDialog.Root open onOpenChange={open => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-black/60 p-4">
          <RadixDialog.Content
            role={role}
            aria-modal="true"
            aria-describedby={undefined}
            className="relative w-full max-w-lg rounded-xl border bg-card p-6 shadow-xl outline-none"
            onCloseAutoFocus={e => {
              e.preventDefault()
              if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
            }}
            onInteractOutside={e => {
              // Messages sit above the dialog; dismissing one must not close it.
              // The marker is on each message because a dismissed one is already detached from the list here.
              if (e.target instanceof Element && e.target.closest("[data-flash-message]")) e.preventDefault()
            }}
          >
            <RadixDialog.Title className="mb-5 pr-10 text-lg font-semibold">{title}</RadixDialog.Title>
            {children}
            <RadixDialog.Close aria-label="Close" className={buttonClass({ variant: "ghost", size: "icon" }, "absolute top-4 right-4")}>
              <FiX aria-hidden />
            </RadixDialog.Close>
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

export default Dialog
