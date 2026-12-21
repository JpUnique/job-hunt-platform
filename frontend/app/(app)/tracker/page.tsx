import { PageHeader } from "@/components/ui";
import Board from "./Board";

export default function TrackerPage() {
  return (
    <>
      <PageHeader title="Applications" subtitle="Follow up at 7 and 14 days; anything quiet after 21 days moves to no reply." />
      <div className="page"><Board /></div>
    </>
  );
}
