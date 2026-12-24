import Sidebar from "../Sidebar";
import MobileNav from "./MobileNav";

export default function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      <Sidebar />

      <main className="min-w-0 flex-1">
        <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col gap-4 p-3.5 pb-24 sm:p-5 sm:pb-24 lg:p-6">
          {children}
        </div>
      </main>

      <MobileNav />
    </div>
  );
}
