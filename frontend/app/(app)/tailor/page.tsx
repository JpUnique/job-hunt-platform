import { Suspense } from "react";
import { PageHeader } from "@/components/ui";
import TailorFlow from "./TailorFlow";

export default function TailorPage() {
  return (
    <>
      <PageHeader title="Tailor a CV" subtitle="Nothing is added that is not in your profile. Every change is yours to accept or reject." />
      <div className="page">
        <Suspense fallback={<p className="quiet">Loading...</p>}><TailorFlow /></Suspense>
      </div>
    </>
  );
}
