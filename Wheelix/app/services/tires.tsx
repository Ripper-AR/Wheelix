import ServiceDirectory, { sampleShops } from "./ServiceDirectory";
export default function TiresPage() {
  return <ServiceDirectory title="Tires" subtitle="Find tire fitting, balancing and repair shops" shops={sampleShops("Tire", "Tire fitting, balancing and repair")} />;
}
