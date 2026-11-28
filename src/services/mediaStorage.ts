import type { AnnotationItem, AnnotatedGuideProject, StepScreenshotOverride } from '../types/lab'

const DB_NAME = 'tactical_loadout_lab_media_v1'
const DB_VERSION = 1
const STORE_STEP_MEDIA = 'step_screenshots'
const STORE_PROJECTS = 'annotated_projects'
const LS_PROJECTS_FALLBACK = 'tll_annotated_projects_v1'
const LS_STEPS_FALLBACK = 'tll_step_screenshots_v1'

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_STEP_MEDIA)) {
        db.createObjectStore(STORE_STEP_MEDIA, { keyPath: 'targetKey' })
      }
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'))
  })
}

export function makeStepMediaKey(targetType: 'lineup' | 'setup', itemId: string, stepNumber: number): string {
  return `${targetType}:${itemId}:step-${stepNumber}`
}

export async function getAllStepScreenshotOverrides(): Promise<Record<string, StepScreenshotOverride>> {
  try {
    const db = await openMediaDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_STEP_MEDIA, 'readonly')
      const store = tx.objectStore(STORE_STEP_MEDIA)
      const req = store.getAll()
      req.onsuccess = () => {
        const list = (req.result ?? []) as StepScreenshotOverride[]
        const record: Record<string, StepScreenshotOverride> = {}
        for (const item of list) {
          record[item.targetKey] = item
        }
        resolve(record)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_STEPS_FALLBACK)
      return raw ? (JSON.parse(raw) as Record<string, StepScreenshotOverride>) : {}
    } catch {
      return {}
    }
  }
}

export async function saveStepScreenshotOverride(override: StepScreenshotOverride): Promise<void> {
  try {
    const db = await openMediaDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STEP_MEDIA, 'readwrite')
      tx.objectStore(STORE_STEP_MEDIA).put(override)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_STEPS_FALLBACK)
      const cur = raw ? (JSON.parse(raw) as Record<string, StepScreenshotOverride>) : {}
      cur[override.targetKey] = override
      localStorage.setItem(LS_STEPS_FALLBACK, JSON.stringify(cur))
    } catch {
      // ignore quota limits cleanly
    }
  }
}

export async function removeStepScreenshotOverride(targetKey: string): Promise<void> {
  try {
    const db = await openMediaDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STEP_MEDIA, 'readwrite')
      tx.objectStore(STORE_STEP_MEDIA).delete(targetKey)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_STEPS_FALLBACK)
      const cur = raw ? (JSON.parse(raw) as Record<string, StepScreenshotOverride>) : {}
      delete cur[targetKey]
      localStorage.setItem(LS_STEPS_FALLBACK, JSON.stringify(cur))
    } catch {
      // ignore
    }
  }
}

export async function getAllAnnotatedProjects(): Promise<AnnotatedGuideProject[]> {
  try {
    const db = await openMediaDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly')
      const req = tx.objectStore(STORE_PROJECTS).getAll()
      req.onsuccess = () => {
        const rows = (req.result ?? []) as AnnotatedGuideProject[]
        rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        resolve(rows)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_PROJECTS_FALLBACK)
      return raw ? (JSON.parse(raw) as AnnotatedGuideProject[]) : []
    } catch {
      return []
    }
  }
}

export async function saveAnnotatedProject(project: AnnotatedGuideProject): Promise<void> {
  try {
    const db = await openMediaDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite')
      tx.objectStore(STORE_PROJECTS).put(project)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_PROJECTS_FALLBACK)
      const list = raw ? (JSON.parse(raw) as AnnotatedGuideProject[]) : []
      const next = [project, ...list.filter((p) => p.id !== project.id)].slice(0, 20)
      localStorage.setItem(LS_PROJECTS_FALLBACK, JSON.stringify(next))
    } catch {
      // ignore
    }
  }
}

export async function deleteAnnotatedProject(id: string): Promise<void> {
  try {
    const db = await openMediaDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite')
      tx.objectStore(STORE_PROJECTS).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    try {
      const raw = localStorage.getItem(LS_PROJECTS_FALLBACK)
      const list = raw ? (JSON.parse(raw) as AnnotatedGuideProject[]) : []
      localStorage.setItem(LS_PROJECTS_FALLBACK, JSON.stringify(list.filter((p) => p.id !== id)))
    } catch {
      // ignore
    }
  }
}

/**
 * Downscales and optimizes uploaded JPG/PNG/WebP screenshots cleanly to max 1600px width,
 * encoding as WebP when supported by the browser (saving ~40-65% database size) with JPEG fallback.
 */
export function readAndOptimizeScreenshotFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const validType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    if (!validType) {
      reject(new Error('Please upload a JPG, PNG, or WebP gameplay screenshot.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read uploaded screenshot file.'))
    reader.onload = () => {
      const rawUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        const maxWidth = 1600
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(rawUrl)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const webpUrl = canvas.toDataURL('image/webp', 0.88)
        if (webpUrl.startsWith('data:image/webp')) {
          resolve(webpUrl)
          return
        }
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        resolve(canvas.toDataURL(mime, 0.88))
      }
      img.onerror = () => reject(new Error('Invalid image file.'))
      img.src = rawUrl
    }
    reader.readAsDataURL(file)
  })
}

export const ANNOTATION_COLOR_HEX: Record<AnnotationItem['color'], string> = {
  red: '#ff4655',
  yellow: '#facc15',
  blue: '#3b82f6',
  green: '#22c55e',
  amber: '#f59e0b',
  violet: '#a855f7',
  white: '#f8fafc',
}
