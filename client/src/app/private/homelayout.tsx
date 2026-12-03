import { Outlet } from "react-router-dom";
import { HomePageHeader } from "@/components/homepage";

export const HomeLayout = () => {
  return (
    <div className="h-dvh overflow-hidden bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30]">
      <HomePageHeader />
      {/* box-content: the padding reserves space for the fixed header (and, on phones, the
          bottom tab bar) while the height leaves exactly the remaining viewport for pages. */}
      <main className="box-content h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] w-full overflow-hidden pt-16 pb-[calc(4rem+env(safe-area-inset-bottom))] md:h-[calc(100dvh-4rem)] md:pb-0">
        <Outlet />
      </main>
    </div>
  );
};
