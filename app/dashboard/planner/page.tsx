import { getServicePriceOverrides } from "@/lib/pricing-server";
import PlannerClient from "./PlannerClient";

export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  const priceOverrides = await getServicePriceOverrides();
  return <PlannerClient priceOverrides={priceOverrides} />;
}
