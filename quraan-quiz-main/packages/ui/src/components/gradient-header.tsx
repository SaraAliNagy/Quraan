import * as React from "react"

import { cn } from "@workspace/ui/lib/utils"

export interface GradientHeaderProps extends React.ComponentProps<"section"> {
  /**
   * Optional variant for different gradient styles
   * @default "default"
   */
  variant?: "default" | "subtle" | "vibrant"

  /**
   * Optional custom CSS variables for gradient colors
   * Allows per-instance customization
   */
  colors?: {
    primary?: string
    secondary?: string
  }
}

/**
 * GradientHeader - A reusable header component with elaborate gradient background
 *
 * @example
 * <GradientHeader>
 *   <div className="flex items-center justify-between">
 *     <h1>Title</h1>
 *     <Actions />
 *   </div>
 * </GradientHeader>
 */
function GradientHeader({
  className,
  variant = "default",
  colors,
  children,
  ...props
}: GradientHeaderProps) {
  const cssVariables = colors
    ? ({
        "--gradient-primary": colors.primary,
        "--gradient-secondary": colors.secondary,
      } as React.CSSProperties)
    : undefined

  // Define gradient intensities based on variant
  const radialGradientIntensity =
    variant === "subtle"
      ? "radial-gradient(900px circle at 10% 20%, color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 15%, transparent), transparent 55%), radial-gradient(700px circle at 95% 0%, color-mix(in oklab, var(--gradient-secondary, var(--color-secondary)) 20%, transparent), transparent 45%)"
      : variant === "vibrant"
        ? "radial-gradient(900px circle at 10% 20%, color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 35%, transparent), transparent 55%), radial-gradient(700px circle at 95% 0%, color-mix(in oklab, var(--gradient-secondary, var(--color-secondary)) 40%, transparent), transparent 45%)"
        : "radial-gradient(900px circle at 10% 20%, color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 25%, transparent), transparent 55%), radial-gradient(700px circle at 95% 0%, color-mix(in oklab, var(--gradient-secondary, var(--color-secondary)) 30%, transparent), transparent 45%)"

  const linearGradientIntensity =
    variant === "subtle"
      ? "linear-gradient(120deg, color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 3%, transparent), color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 8%, transparent))"
      : "linear-gradient(120deg, color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 6%, transparent), color-mix(in oklab, var(--gradient-primary, var(--color-primary)) 16%, transparent))"

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-3xl border bg-card",
        className
      )}
      style={cssVariables}
      {...props}
    >
      {/* Radial gradient layers */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: radialGradientIntensity,
        }}
      />
      {/* Linear gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: linearGradientIntensity,
        }}
      />
      {/* Content */}
      <div className="relative z-10 p-6">{children}</div>
    </section>
  )
}

export { GradientHeader }
