import type { Buffer } from 'node:buffer'

import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises'
import { join, normalize } from 'node:path'
import { cwd } from 'node:process'

export interface EmojiContext {
  name: string
  imageCount: number
}

export interface EmojiImage {
  name: string
  url: string // Local file URL or relative path
}

export class EmojiManager {
  private readonly baseDir: string

  constructor(dataDir?: string) {
    this.baseDir = dataDir ? join(dataDir, 'emojis') : join(cwd(), 'data', 'emojis')
  }

  async init(): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
  }

  private getSafePath(context: string, filename?: string): string {
    // Prevent directory traversal
    const safeContext = normalize(context).replace(/^(\.\.(\/|\\|$))+/, '')
    const contextPath = join(this.baseDir, safeContext)

    if (!filename) {
      return contextPath
    }

    const safeFilename = normalize(filename).replace(/^(\.\.(\/|\\|$))+/, '')
    return join(contextPath, safeFilename)
  }

  async listContexts(): Promise<EmojiContext[]> {
    try {
      const entries = await readdir(this.baseDir, { withFileTypes: true })
      const contexts: EmojiContext[] = []

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const contextPath = join(this.baseDir, entry.name)
          const files = await readdir(contextPath)
          const imageCount = files.filter(f => /\.(?:png|jpg|jpeg|gif|webp)$/i.test(f)).length
          contexts.push({
            name: entry.name,
            imageCount,
          })
        }
      }

      return contexts
    }
    catch {
      return []
    }
  }

  async createContext(name: string): Promise<void> {
    const path = this.getSafePath(name)
    await mkdir(path, { recursive: true })
  }

  async listImages(context: string): Promise<EmojiImage[]> {
    try {
      const path = this.getSafePath(context)
      const files = await readdir(path)

      return files
        .filter(f => /\.(?:png|jpg|jpeg|gif|webp)$/i.test(f))
        .map(f => ({
          name: f,
          url: `file://${join(path, f)}`,
        }))
    }
    catch {
      return []
    }
  }

  async saveImage(context: string, name: string, data: Buffer): Promise<string> {
    const contextPath = this.getSafePath(context)
    await mkdir(contextPath, { recursive: true })

    const filePath = this.getSafePath(context, name)
    await writeFile(filePath, data)
    return filePath
  }

  async deleteImage(context: string, name: string): Promise<void> {
    const filePath = this.getSafePath(context, name)
    await unlink(filePath)
  }

  async getImagePath(context: string, name: string): Promise<string | null> {
    const filePath = this.getSafePath(context, name)
    try {
      await stat(filePath)
      return filePath
    }
    catch {
      return null
    }
  }

  /**
   * Randomly pick an image from a context
   */
  async pickRandomImage(context: string): Promise<string | null> {
    const images = await this.listImages(context)
    if (images.length === 0)
      return null

    const random = images[Math.floor(Math.random() * images.length)]
    return this.getImagePath(context, random.name)
  }
}
