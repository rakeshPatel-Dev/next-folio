"use client"

import * as React from "react"
import Link from "next/link"
import posthog from "posthog-js"

type TrackedLinkProps = Omit<React.ComponentPropsWithoutRef<"a">, "href"> & {
  href: string
  event: string
  properties?: Record<string, unknown>
}

export const TrackedLink = React.forwardRef<HTMLAnchorElement, TrackedLinkProps>(
  function TrackedLink({ href, event, properties, onClick, ...props }, ref) {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      posthog.capture(event, properties)
      onClick?.(e)
    }

    if (/^(https?:|mailto:|tel:)/.test(href)) {
      return <a ref={ref} href={href} {...props} onClick={handleClick} />
    }

    return <Link ref={ref} href={href} {...props} onClick={handleClick} />
  },
)
