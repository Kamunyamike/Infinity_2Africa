import { defineStore } from 'pinia'
import { ref } from 'vue'
import { loadJSON, saveJSON, isObject } from '@/lib/storage'

export const WALLPAPERS = [
  { id: 'horizon', name: 'Nairobi Horizon', css: 'radial-gradient(1200px 600px at 80% 110%, #0e7490 0%, transparent 60%), radial-gradient(900px 500px at 10% -10%, #1d4ed8 0%, transparent 55%), linear-gradient(160deg, #0a1630 0%, #0b1d3f 55%, #0a1630 100%)' },
  { id: 'savanna', name: 'Savanna Dusk', css: 'radial-gradient(900px 500px at 50% 120%, #b45309aa 0%, transparent 60%), linear-gradient(180deg, #0b1d3f 0%, #1e3a8a 60%, #7c2d12 130%)' },
  { id: 'grid', name: 'Blueprint', css: 'linear-gradient(#0a163080, #0a163080), repeating-linear-gradient(0deg, #1e3a8a33 0 1px, transparent 1px 40px), repeating-linear-gradient(90deg, #1e3a8a33 0 1px, transparent 1px 40px), #0a1630' },
  { id: 'ocean', name: 'Indian Ocean', css: 'radial-gradient(800px 400px at 20% 100%, #0891b2 0%, transparent 60%), linear-gradient(200deg, #0c4a6e 0%, #0a1630 70%)' },
] as const

export type WallpaperId = (typeof WALLPAPERS)[number]['id']

interface Prefs {
  wallpaper: WallpaperId
  use24h: boolean
}

export const usePrefs = defineStore('prefs', () => {
  const ownerId = ref<string | null>(null)
  const wallpaper = ref<WallpaperId>('horizon')
  const use24h = ref(true)

  function load(userId: string) {
    ownerId.value = userId
    const p = loadJSON<Prefs | null>(`prefs:${userId}`, null, (v): v is Prefs => isObject(v))
    wallpaper.value = WALLPAPERS.some((w) => w.id === p?.wallpaper) ? p!.wallpaper : 'horizon'
    use24h.value = p?.use24h ?? true
  }
  function persist() {
    if (ownerId.value) saveJSON(`prefs:${ownerId.value}`, { wallpaper: wallpaper.value, use24h: use24h.value })
  }
  function setWallpaper(id: WallpaperId) {
    wallpaper.value = id
    persist()
  }
  function setUse24h(v: boolean) {
    use24h.value = v
    persist()
  }
  return { wallpaper, use24h, load, setWallpaper, setUse24h }
})
