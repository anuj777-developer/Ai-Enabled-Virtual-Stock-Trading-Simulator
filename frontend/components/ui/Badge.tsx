export default function Badge({ text }: { text: string }) {
  return <span className="px-2 py-1 rounded-md border border-border-primary text-xs">{text}</span>;
}
