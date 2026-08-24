import { toastController } from '@/presentation/components/toast'

import Layout from '@/presentation/layouts/Layout'

export const makeLayout = ({ children }: { children?: React.ReactNode }) => (
  <Layout toast={toastController()}>{children}</Layout>
)
