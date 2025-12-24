/**
 * 合并 Tailwind CSS 类名的工具函数
 * 类似于 shadcn/ui 的 cn 函数
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
