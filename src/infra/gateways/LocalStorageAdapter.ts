'use client'

import { Storage } from '@/domain/gateways'

export class LocalStorageAdapter<Value> implements Storage<Value> {
  constructor(readonly entryName = '') {}

  exists(): boolean {
    return Boolean(this.get())
  }

  set(value: Value): void {
    localStorage.setItem(this.entryName, JSON.stringify(value))
  }

  get(): Value | null {
    const value = localStorage.getItem(this.entryName)
    if (value) return JSON.parse(value) as Value
    return null
  }

  update(value: Value): void {
    const currentValue = this.get()
    if (currentValue) this.set(Object.assign(currentValue, value))
  }

  remove(): void {
    localStorage.removeItem(this.entryName)
  }
}
