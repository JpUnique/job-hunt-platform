import type { RankedJob } from "@cv-forge/core";
import { loadShortlist } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import JobsBoard from "./JobsBoard";
import PastePost from "./PastePost";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  const ranked = loadShortlist<RankedJob>();
  return (
    <>
      <PageHeader
        title="Jobs"
        subtitle={<>From company hiring boards, Remotive, HN Who is Hiring and careers pages. Run <code>pnpm jobs:scan</code> to refresh.</>}
      />
      <div className="page split">
        <JobsBoard ranked={ranked} />
        <div className="sticky"><PastePost /></div>
      </div>
    </>
  );
}
