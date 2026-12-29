import type { Metadata } from "next";
import { AssumptionsScreen } from "@/components/assumptions-screen";

export const metadata: Metadata = { title: "Assumptions" };

export default function AssumptionsPage() {
  return <AssumptionsScreen />;
}
