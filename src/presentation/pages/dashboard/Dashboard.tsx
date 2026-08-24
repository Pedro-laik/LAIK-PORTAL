import { type Toast } from "@/presentation/components/toast";

interface IDashboardProps {
  toast: Toast;
}

const DashboardPage = ({ toast }: IDashboardProps) => {
  return (
    <div className="container  p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"></div>
  );
};

export { DashboardPage };
