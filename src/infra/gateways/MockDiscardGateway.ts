'use client'

import type { IProperty } from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks/properties'

const STORAGE_KEY = 'mobi-discards'

export class MockDiscardGateway {
  private getDiscardIds(): string[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }

  private setDiscardIds(ids: string[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  }

  async toggleDiscard(propertyId: string): Promise<{ isDiscarded: boolean }> {
    const ids = this.getDiscardIds()
    const index = ids.indexOf(propertyId)

    if (index >= 0) {
      ids.splice(index, 1)
      this.setDiscardIds(ids)
      return { isDiscarded: false }
    } else {
      ids.push(propertyId)
      this.setDiscardIds(ids)
      return { isDiscarded: true }
    }
  }

  async listDiscards(): Promise<IProperty[]> {
    const ids = this.getDiscardIds()
    return MOCK_PROPERTIES.filter((p) => ids.includes(p.id))
  }

  async isDiscarded(propertyId: string): Promise<boolean> {
    const ids = this.getDiscardIds()
    return ids.includes(propertyId)
  }
}
