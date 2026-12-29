import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PropertyScreen } from "@/components/property-screen";
import { listingExists } from "@/db/queries";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Property analysis" };

export default async function PropertyPage({ params }: Props) {
  const { id } = await params;
  if (!(await listingExists(id))) notFound();
  return <PropertyScreen id={id} />;
}
