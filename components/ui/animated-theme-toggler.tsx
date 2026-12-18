"use client"
import { forwardRef, useCallback, useRef } from "react"
import posthog from "posthog-js"
import { Moon, Sun } from "lucide-react"
import { flushSync } from "react-dom"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { useIsMounted } from "@/hooks/useIsMounted"

interface AnimatedThemeTogglerProps extends React.ComponentPropsWithoutRef<"button"> {
  duration?: number
  buttonClassName?: string
}

export const AnimatedThemeToggler = forwardRef<HTMLButtonElement, AnimatedThemeTogglerProps>(
  function AnimatedThemeToggler(
    { className, duration = 400, buttonClassName, ...props },
    forwardedRef,
  ) {
    const { resolvedTheme, setTheme } = useTheme()
    const buttonRef = useRef<HTMLButtonElement>(null)
    const mounted = useIsMounted()

    // Only read theme after mount so SSR + first client paint match (Moon placeholder).
    const isDark = mounted && resolvedTheme === "dark"

    const setButtonRef = useCallback(
      (node: HTMLButtonElement | null) => {
        buttonRef.current = node

        if (typeof forwardedRef === "function") {
          forwardedRef(node)
          return
        }

        if (forwardedRef) {
          forwardedRef.current = node
        }
      },
      [forwardedRef],
    )

    const toggleTheme = useCallback(async () => {
      if (!buttonRef.current) return

      const nextTheme = isDark ? "light" : "dark"
      posthog.capture("theme_changed", { to: nextTheme, method: "button" })
      if (typeof document.startViewTransition !== "function") {
        setTheme(nextTheme)
        return
      }

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme)
        })
      })

      await transition.ready

      const { top, left, width, height } = buttonRef.current.getBoundingClientRect()
      const x = left + width / 2
      const y = top + height / 2
      const maxRadius = Math.hypot(
        Math.max(left, window.innerWidth - left),
        Math.max(top, window.innerHeight - top),
      )
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`],
        },
        {
          duration,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        },
      )
    }, [duration, isDark, setTheme])

    return (
      <button
        ref={setButtonRef}
        {...props}
        onClick={toggleTheme}
        type="button"
        aria-label="Toggle theme"
        className={cn(className)}
      >
        {isDark ? (
          <Sun className={cn(buttonClassName)} />
        ) : (
          <Moon className={cn(buttonClassName)} />
        )}
      </button>
    )
  },
)
