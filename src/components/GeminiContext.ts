import { createContext } from 'react'
import type { GeminiSettings } from '../lib/gemini'

export const GeminiContext = createContext({
  revision: 0,
  settings: { apiKey: '', model: 'gemini-4-hydrogen' } as GeminiSettings,
  open: () => {},
})
