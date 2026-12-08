import ServiceDirectory, { sampleShops } from "./ServiceDirectory";
export default function GlassPage() {
  return <ServiceDirectory title="Glass Repair" subtitle="Find car glass and windscreen repair shops" shops={sampleShops("Glass", "Windscreen and window repair")} />;
}
