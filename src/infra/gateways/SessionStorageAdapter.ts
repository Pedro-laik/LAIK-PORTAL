'use client'

import { Storage } from '@/domain/gateways'

export class SessionStorageAdapter<Value> implements Storage<Value> {
  constructor(readonly entryName = '') {}

  exists(): boolean {
    return Boolean(this.get())
  }

  set(value: Value): void {
    sessionStorage.setItem(this.entryName, JSON.stringify(value))
  }

  get(): Value | null {
    const value = sessionStorage.getItem(this.entryName)
    if (value) return JSON.parse(value) as Value
    return null
  }

  update(value: Value): void {
    const currentValue = this.get()
    if (currentValue) this.set(Object.assign(currentValue, value))
  }

  remove(): void {
    sessionStorage.removeItem(this.entryName)
  }
}
