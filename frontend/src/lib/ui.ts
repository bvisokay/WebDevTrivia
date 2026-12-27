/** Join class names, skipping falsy values. */
export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ")

const BUTTON_BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-55"

const BUTTON_VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  outline: "border border-border bg-card text-foreground hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  danger: "bg-[#c62828] text-white hover:bg-[#a51f1f]"
}

const BUTTON_SIZES = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "size-9 text-base"
}

export type ButtonStyle = { variant?: keyof typeof BUTTON_VARIANTS; size?: keyof typeof BUTTON_SIZES }

/** Button classes, also used for links that should look like buttons. */
export const buttonClass = ({ variant = "primary", size = "md" }: ButtonStyle = {}, className?: string) =>
  cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)

export const linkClass = "font-medium text-link underline underline-offset-4 hover:no-underline"

const CONTROL =
  "block w-full rounded-lg border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground sm:text-sm " +
  "aria-invalid:border-danger disabled:opacity-55"

export const inputClass = `${CONTROL} h-10`
export const textareaClass = `${CONTROL} resize-y py-2 leading-relaxed`
