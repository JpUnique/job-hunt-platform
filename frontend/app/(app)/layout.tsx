import type { ReactNode } from "react";
import Sidebar from "@/components/Sidebar";

/** Private workspace: sidebar + content. The public portfolio lives outside this group. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <div className="content">{children}</div>
    </div>
  );
}
