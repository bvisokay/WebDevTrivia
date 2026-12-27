import type { ComponentProps } from "react"
import { cn } from "../../lib/ui"

const Card = ({ className, ...props }: ComponentProps<"div">) => (
  <div className={cn("rounded-xl border bg-card shadow-xs", className)} {...props} />
)

export default Card
