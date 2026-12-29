const FLIP: [string, string][] = [
  ["Gross spread", "ARV \u2212 price \u2212 repairs"],
  ["Holding costs", "months \u00d7 (price \u00d7 yearly tax and insurance rate \u00f7 12 + monthly upkeep)"],
  ["Total invested", "price + repairs + buying costs + holding costs"],
  ["Net profit", "ARV \u2212 total invested \u2212 selling costs"],
  ["ROI", "net profit \u00f7 total invested"],
  ["Break-even resale value", "total invested \u00f7 (1 \u2212 selling cost rate)"],
  ["Most you can pay", "the price at which ROI equals your target, with every other input unchanged"],
];

const HOLD: [string, string][] = [
  ["Effective rent", "monthly rent \u00d7 12 \u00d7 (1 \u2212 vacancy)"],
  ["Operating expenses", "management + property tax + insurance + maintenance"],
  ["NOI", "effective rent \u2212 operating expenses"],
  ["Total acquisition cost", "price + repairs + buying costs"],
  ["Gross rental yield", "monthly rent \u00d7 12 \u00f7 total acquisition cost"],
  ["Yield on cost", "NOI \u00f7 total acquisition cost"],
  [
    "Break-even rent",
    "(property tax + insurance + maintenance) \u00f7 (1 \u2212 vacancy) \u00f7 (1 \u2212 management) \u00f7 12",
  ],
  ["Most you can pay", "(NOI \u00f7 your target yield \u2212 repairs) \u00f7 (1 + buying cost rate)"],
];

function List({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="mt-2 space-y-2.5 text-sm">
        {items.map(([name, formula]) => (
          <div key={name}>
            <dt className="font-medium">{name}</dt>
            <dd className="text-muted">{formula}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Formulas() {
  return (
    <section aria-labelledby="formulas" className="panel p-5">
      <h2 id="formulas" className="section-title">
        Formulas and ranking rules
      </h2>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <List title="Fix and flip" items={FLIP} />
        <List title="Buy and hold" items={HOLD} />
      </div>
      <h3 className="mt-6 text-sm font-semibold">How listings are ranked</h3>
      <ul className="mt-2 max-w-prose list-disc space-y-1.5 pl-5 text-sm text-muted">
        <li>
          Flips rank by ROI and rentals by yield on cost, compared at full precision. You can switch to dollars instead.
        </li>
        <li>A listing meets your target if the return shown, to one decimal, is at least the target.</li>
        <li>If two are equal, the other measure decides, then the listing ID.</li>
        <li>Pending sales and listings with missing figures are shown but not ranked.</li>
        <li>Suspicious data is flagged and never changes the rank. You decide whether to believe it.</li>
      </ul>
      <h3 className="mt-6 text-sm font-semibold">What this leaves out</h3>
      <ul className="mt-2 max-w-prose list-disc space-y-1.5 pl-5 text-sm text-muted">
        <li>
          Purchases are modeled in cash, so there is no loan interest and no cash-on-cash return. Borrowing would lower
          flip profit.
        </li>
        <li>
          Rental yield describes a full year after renovation. It leaves out rent lost and holding costs paid while work
          is done, so slow renovations look better than they are.
        </li>
        <li>Income tax, capital gains tax and future price changes are not included.</li>
      </ul>
    </section>
  );
}
