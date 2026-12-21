"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoardIcon, FileIcon, HomeIcon, SearchIcon, UserIcon } from "./icons";

const NAV = [
  { href: "/", label: "Today", Icon: HomeIcon },
  { href: "/jobs", label: "Jobs", Icon: SearchIcon },
  { href: "/tailor", label: "Tailor a CV", Icon: FileIcon },
  { href: "/tracker", label: "Applications", Icon: BoardIcon },
];

export default function Sidebar() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">cf</span>cv-forge</div>
      <div className="nav-section">Workspace</div>
      {NAV.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className={`nav-link${active(href) ? " active" : ""}`}><Icon />{label}</Link>
      ))}
      <div className="nav-section">Public</div>
      <Link href="/portfolio" className="nav-link" target="_blank"><UserIcon />Portfolio</Link>
      <div className="sidebar-foot">Every line traces back to your profile. You send every application.</div>
    </aside>
  );
}
