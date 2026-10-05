import { Outlet } from "react-router-dom";
import { HomePageHeader } from "@/components/homepage";

export const HomeLayout = () => {
  return (
    <div className="h-dvh overflow-hidden bg-[#f8f9ff] font-[DM_Sans] text-[#0b1c30]">
      <HomePageHeader />
      <main className="h-[calc(100dvh-4rem)] w-full overflow-hidden pt-16 box-content">
        <Outlet />
      </main>
    </div>
  );
};
