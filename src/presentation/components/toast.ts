import type { ReactNode } from 'react'

// Shim de toast (no-op) — substitui o `toastController`/`Toast` do
// `@kenlo/design-system`, que foi removido do projeto. Este mecanismo vinha do
// boilerplate e NÃO é usado pelo portal; a interface é mantida apenas para o
// código legado compilar. Se um dia precisar de toasts, plugar aqui uma lib
// pública (ex.: sonner / react-hot-toast) sem depender de registry privado.

export type Toast = {
  toastContainer: ReactNode
}

export function toastController(): Toast {
  return { toastContainer: null }
}
