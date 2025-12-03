export function apiBase(): string {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('apiBase')
    if (stored) return stored
  }
  return import.meta.env.VITE_API_URL || '/api'
}

export function setApiBase(url: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('apiBase', url)
  }
}
