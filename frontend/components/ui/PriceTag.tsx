export default function PriceTag({ value }: { value: number }) {
  return <span className="mono">{value.toFixed(2)}</span>;
}
