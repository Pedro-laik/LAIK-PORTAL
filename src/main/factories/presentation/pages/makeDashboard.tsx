import { DashboardPage } from "@/presentation/pages";

import { toastController } from "@/presentation/components/toast";

export const makeDashboardPage = () => (
  <DashboardPage toast={toastController()} />
);
