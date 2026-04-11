import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const SECONDS_IN_MINUTE = 60;

/**
 * Formats seconds into a string in the format M:SS or MM:SS
 * @param seconds The number of seconds to format
 * @param padMinutes Whether to pad the minutes with a leading zero (default: false)
 * @returns A formatted time string
 */
export function formatTime(seconds: number, padMinutes: boolean = false): string {
  const mins = Math.floor(seconds / SECONDS_IN_MINUTE);
  const secs = Math.floor(seconds % SECONDS_IN_MINUTE);
  const minsStr = padMinutes ? mins.toString().padStart(2, '0') : mins.toString();
  return `${minsStr}:${secs.toString().padStart(2, '0')}`;
}
