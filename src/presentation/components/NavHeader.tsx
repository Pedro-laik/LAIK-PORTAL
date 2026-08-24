interface NavHeaderProps {
  title: string;
  right?: React.ReactNode;
}

export const NavHeader = ({ title, right }: NavHeaderProps) => {
  return (
    <div className="bg-white">
      <div className="container  flex items-center justify-between px-4 sm:px-4 py-4">
        <div className="px-8 py-4 font-bold text-3xl">{title}</div>
        {right}
      </div>
    </div>
  );
};
