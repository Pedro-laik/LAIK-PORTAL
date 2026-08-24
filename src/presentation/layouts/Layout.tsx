import { type Toast } from "@/presentation/components/toast";
import { NavHeader } from "../components/NavHeader";

type LayoutProps = {
  toast: Toast;
  children: React.ReactNode;
};

const Layout = ({ toast, children }: LayoutProps) => {
  return (
    <div>
      <NavHeader title="boilerplate" />
      {children}
      {toast.toastContainer}
    </div>
  );
};

export default Layout;
