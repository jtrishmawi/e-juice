import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const decimal = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** To the nearest tenth, the French way: 66,7. */
export const formatDecimal = (value: number) => decimal.format(value)

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 })

/** For what was typed, which is often a whole number: 30, or 12,5. */
export const formatNumber = (value: number) => number.format(value)
