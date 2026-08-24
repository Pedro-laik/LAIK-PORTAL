interface Storage<Value> {
  entryName: string
  exists(): boolean
  set(value: Value): void
  update(value: Value): void
  get(): Value | null
  remove(): void
}

export type { Storage }
