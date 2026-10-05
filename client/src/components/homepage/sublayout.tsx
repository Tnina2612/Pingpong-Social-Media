export const SubLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="mx-auto flex h-full w-full max-w-[1600px] items-stretch justify-center gap-5 px-5 py-4 2xl:gap-6 2xl:px-6">
      {children}
    </div>
  );
};
