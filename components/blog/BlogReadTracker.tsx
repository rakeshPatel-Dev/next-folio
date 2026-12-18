"use client"

import { useEffect } from "react"
import posthog from "posthog-js"

const THRESHOLDS = [75, 100] as const

export function BlogReadTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const tracked = new Set<number>()

    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight
      const percent = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 100

      for (const threshold of THRESHOLDS) {
        if (percent >= threshold && !tracked.has(threshold)) {
          tracked.add(threshold)
          posthog.capture("blog_post_read", { post_slug: slug, percent: threshold })
        }
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener("scroll", onScroll)
  }, [slug])

  return null
}
