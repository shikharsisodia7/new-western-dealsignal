import { money, rateText } from "@/lib/format";

interface Props {
  asking: number;
  max: number;
  target: number;
  meetsTarget: boolean;
}

/** Asking price against the most the visitor can pay, on one scale. */
export function OfferRuler({ asking, max, target, meetsTarget }: Props) {
  if (max <= 0)
    return <p className="text-sm text-night-muted">No price reaches {rateText(target)} with these estimates.</p>;
  const room = max - asking;
  const low = Math.min(asking, max) * 0.8;
  const high = Math.max(asking, max) * 1.08;
  const at = (v: number) => ((v - low) / (high - low)) * 100;
  // A return just under the target can round up to it. Then the asking price is close enough, not too high.
  const atTarget = meetsTarget && room < 0;
  const good = room >= 0 || atTarget;
  return (
    <div>
      <p className="text-lg font-semibold tracking-tight">
        {atTarget
          ? "The asking price is about the most to pay"
          : good
            ? `${money(room)} of room above the asking price`
            : `Needs ${money(-room)} off the asking price`}
      </p>
      <div aria-hidden className="relative mt-4 h-2.5 rounded-full bg-night-line">
        <span
          className={`absolute inset-y-0 transition-[left,width] duration-300 ${good ? "bg-mint" : "bg-coral"}`}
          style={{
            left: `${at(Math.min(asking, max))}%`,
            width: `${at(Math.max(asking, max)) - at(Math.min(asking, max))}%`,
          }}
        />
        {[asking, max].map((v, i) => (
          <span
            key={i}
            className={`absolute top-1/2 size-5 -translate-1/2 rounded-full border-4 border-night transition-[left] duration-300 ${i === 0 ? "bg-white" : good ? "bg-mint" : "bg-coral"}`}
            style={{ left: `${at(v)}%` }}
          />
        ))}
      </div>
      <dl className={`mt-3 flex justify-between gap-4 text-sm ${room >= 0 ? "" : "flex-row-reverse"}`}>
        <div className={room >= 0 ? "" : "text-right"}>
          <dt className="text-night-muted">Asking</dt>
          <dd className="font-semibold">{money(asking)}</dd>
        </div>
        <div className={room >= 0 ? "text-right" : ""}>
          <dt className="text-night-muted">Most you can pay for {rateText(target)}</dt>
          <dd className="font-semibold">{money(max)}</dd>
        </div>
      </dl>
    </div>
  );
}
