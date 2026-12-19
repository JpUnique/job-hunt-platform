import Link from "next/link";
export const dynamic = "force-dynamic";
import { loadProfile, loadShortlist } from "@/lib/data";

export default function Home() {
  const p = loadProfile();
  const shortlist = loadShortlist<{ hidden: boolean }>();
  const unconfirmed = [
    ...p.summary.claims.filter((c) => c.status === "unconfirmed").map((c) => c.text),
    ...p.skills.flatMap((g) => g.items.filter((i) => i.status === "unconfirmed").map((i) => i.name)),
  ];
  return (
    <>
      <h1>Hi {p.name.split(" ")[0]}</h1>
      <div className="card">
        <b>{shortlist.filter((s) => !s.hidden).length}</b> jobs on today&apos;s shortlist,{" "}
        {shortlist.filter((s) => s.hidden).length} hidden as spam, ghost, ineligible or poor fit.{" "}
        <Link href="/jobs">See jobs</Link>
      </div>
      <div className="card">
        Paste a job posting to get a tailored CV and cover note. <Link href="/tailor">Tailor a CV</Link>
      </div>
      {unconfirmed.length > 0 && (
        <div className="card warning">
          Not yet confirmed in your profile, flagged whenever used: {unconfirmed.join(", ")}.
        </div>
      )}
    </>
  );
}
