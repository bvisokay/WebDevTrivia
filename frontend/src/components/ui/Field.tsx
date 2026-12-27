import type { ReactNode } from "react"

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string }

type FieldProps = {
  id: string
  label: string
  /** Validation message, shown under the control and announced with it */
  error?: string | false
  /** Extra content on the label row, for example a link */
  action?: ReactNode
  /** Render the control, spreading the given props on it */
  children: (props: ControlProps) => ReactNode
}

const Field = ({ id, label, error, action, children }: FieldProps) => {
  const errorId = `${id}-error`
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {action}
      </div>
      {children(error ? { id, "aria-invalid": true, "aria-describedby": errorId } : { id })}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default Field
