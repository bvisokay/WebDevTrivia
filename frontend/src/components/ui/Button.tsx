import type { ComponentProps } from "react"
import { buttonClass, type ButtonStyle } from "../../lib/ui"

type ButtonProps = ComponentProps<"button"> & ButtonStyle

const Button = ({ variant, size, className, type = "button", ...props }: ButtonProps) => (
  <button type={type} className={buttonClass({ variant, size }, className)} {...props} />
)

export default Button
