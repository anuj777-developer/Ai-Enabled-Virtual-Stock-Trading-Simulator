const tickerItems = [
  'NIFTY 50 22,345 ? 1.20%',
  'RELIANCE 2,945 ? 0.40%',
  'TCS 3,800 ? 0.90%',
  'INFY 1,560 ? 0.60%',
  'HDFCBANK 1,430 ? 0.20%',
  'SENSEX 73,992 ? 0.72%'
];

const tickerLine = tickerItems.join('   |   ');

export default function TickerTape() {
  return (
    <div className="absolute bottom-0 left-0 right-0 border-t border-emerald-500/20 bg-slate-950/80 py-2 text-xs text-emerald-300 backdrop-blur-xl">
      <div className="relative overflow-hidden whitespace-nowrap">
        <div className="inline-flex min-w-full animate-marquee gap-10 pr-10">
          <span>{tickerLine}</span>
          <span>{tickerLine}</span>
        </div>
      </div>
    </div>
  );
}
