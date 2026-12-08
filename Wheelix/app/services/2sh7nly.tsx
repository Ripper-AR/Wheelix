import ServiceDirectory, { sampleShops } from "./ServiceDirectory";
export default function ChargingPage() {
  return <ServiceDirectory title="Electrical & Charging" subtitle="Find nearby charging and electrical shops" shops={sampleShops("Charge", "Charging, batteries and electrical repair")} openMaps />;
}
