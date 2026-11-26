"use client"

import { useCallback, type ReactNode } from "react"

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const ref = useCallback((node: HTMLDivElement | null) => {
    if (!node || typeof IntersectionObserver === "undefined") return

    node.classList.add("reveal-pending")

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.remove("reveal-pending")
            node.classList.add("reveal-in")
            io.disconnect()
            break
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -48px 0px" }
    )
    io.observe(node)

    return () => {
      io.disconnect()
      node.classList.remove("reveal-pending", "reveal-in")
    }
  }, [])

  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={{ transitionDelay: delay ? `${delay}ms` : undefined }}
    >
      {children}
    </div>
  )
}
