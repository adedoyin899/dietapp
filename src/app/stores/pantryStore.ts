import { create } from 'zustand'
import { parsePantryInput } from '@/core/fridgeMatcher'
import { addPantryItem, clearPantry, getPantryItems, removePantryItem } from '@/data/repo'
import type { PantryItem } from '@/data/types'

interface PantryState {
  items: PantryItem[]
  loaded: boolean
  load: () => Promise<void>
  /** Parses free text ("2 cups rice, tomatoes…") and adds new items, deduped. */
  addFromText: (text: string) => Promise<void>
  remove: (id: string) => Promise<void>
  clear: () => Promise<void>
}

export const usePantryStore = create<PantryState>()((set, get) => ({
  items: [],
  loaded: false,

  load: async () => {
    set({ items: await getPantryItems(), loaded: true })
  },

  addFromText: async (text) => {
    const existing = new Set(get().items.map((i) => i.normalizedName))
    const added: PantryItem[] = []
    for (const normalizedName of parsePantryInput(text)) {
      if (existing.has(normalizedName)) continue
      existing.add(normalizedName)
      added.push({
        id: crypto.randomUUID(),
        name: normalizedName,
        normalizedName,
        addedAt: new Date().toISOString(),
      })
    }
    await Promise.all(added.map(addPantryItem))
    if (added.length > 0) set({ items: [...get().items, ...added] })
  },

  remove: async (id) => {
    await removePantryItem(id)
    set({ items: get().items.filter((i) => i.id !== id) })
  },

  clear: async () => {
    await clearPantry()
    set({ items: [] })
  },
}))
