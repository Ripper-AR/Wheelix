import ServiceDirectory, { sampleShops } from "./ServiceDirectory";
export default function PaintingPage() {
  return <ServiceDirectory title="Painting" subtitle="Find car paint and body repair shops" shops={sampleShops("Paint", "Car painting and body repair")} />;
}
