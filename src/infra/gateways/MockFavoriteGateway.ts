'use client'

import type { IProperty } from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks/properties'

const STORAGE_KEY = 'mobi-favorites'

export class MockFavoriteGateway {
  private getFavoriteIds(): string[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }

  private setFavoriteIds(ids: string[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  }

  async toggleFavorite(propertyId: string): Promise<{ isFavorite: boolean }> {
    const ids = this.getFavoriteIds()
    const index = ids.indexOf(propertyId)

    if (index >= 0) {
      ids.splice(index, 1)
      this.setFavoriteIds(ids)
      return { isFavorite: false }
    } else {
      ids.push(propertyId)
      this.setFavoriteIds(ids)
      return { isFavorite: true }
    }
  }

  async listFavorites(): Promise<IProperty[]> {
    const ids = this.getFavoriteIds()
    return MOCK_PROPERTIES.filter((p) => ids.includes(p.id))
  }

  async isFavorite(propertyId: string): Promise<boolean> {
    const ids = this.getFavoriteIds()
    return ids.includes(propertyId)
  }
}
