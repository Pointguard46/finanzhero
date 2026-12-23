// Learning content (English). A lesson = { id, titel, kurz, dauer, inhalt (HTML), formel, rechner, quiz }.
// rechner.felder: [key, label, min, max, step, start, unit]
// rechner.rechne(v) returns { werte: [[name, text]], satz, chart? }
const eur = (n, d = 0) => n.toLocaleString("en-GB", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d });
const zahl = (n, d = 1) => n.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => zahl(n, d) + "%";
const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => [i, f(i)]);
const normCdf = (x) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const p = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
};

const LEKTIONEN = [
  {
    id: "zinseszins", dauer: 5, titel: "Compound interest and the time value of money",
    kurz: "€100 today is worth more than €100 in ten years. Almost every other model builds on this.",
    inhalt: `<p>Money you have today can be invested. That is why it is worth more than the same amount later. If you leave the returns in, they earn interest too the next year: <mark>interest on interest makes wealth grow not evenly but faster and faster.</mark></p>
<h3>Calculating in both directions</h3>
<p><b>Compounding</b> answers: what will my money become? <b>Discounting</b> turns the question around: what is a future payment worth today? At 5% interest, €1,000 in ten years is worth about €614 today. Exactly this step is later used to value stocks, bonds and whole companies.</p>
<h3>The rule of 72</h3>
<p>Divide 72 by the interest rate and you know roughly how many years it takes for money to double. At 6% it is about 12 years.</p>
<h3>Limits</h3>
<p>The formula assumes the same return every year. On the stock market it fluctuates, and taxes, fees and inflation still have to be deducted.</p>`,
    formel: ["Future value = Starting capital × (1 + r)ⁿ", "Present value = Payment ÷ (1 + r)ⁿ", "r = interest rate per year, n = number of years"],
    rechner: {
      titel: "What will your money become?",
      felder: [["k", "Starting capital", 0, 50000, 500, 5000, "€"], ["s", "Monthly savings", 0, 1000, 25, 150, "€"], ["r", "Return per year", 0, 12, 0.5, 6, "%"], ["n", "Term", 1, 40, 1, 25, "years"]],
      rechne(v) {
        const m = Math.pow(1 + v.r / 100, 1 / 12) - 1;
        const wert = (j) => v.k * Math.pow(1 + m, j * 12) + (m ? v.s * (Math.pow(1 + m, j * 12) - 1) / m : v.s * 12 * j);
        const ein = (j) => v.k + v.s * 12 * j, e = wert(v.n), i = ein(v.n);
        return { werte: [["Final capital", eur(e)], ["Paid in yourself", eur(i)], ["Returns", eur(e - i)]],
          satz: e > 0 ? `${pct((e - i) / e * 100, 0)} of the final capital comes from returns, not from your contributions.` : "",
          chart: { x: "Year", fmt: (y) => eur(y), reihen: [["With compound interest", reihe(v.n, wert)], ["Paid in", reihe(v.n, ein)]] } };
      },
    },
    quiz: [
      { f: "Roughly how many years does it take for money to double at an 8% return?", a: ["5 years", "9 years", "12.5 years"], r: 1, e: "72 ÷ 8 = 9. The rule of 72 gives a good approximation." },
      { f: "The interest rate rises. What happens to today’s value of a future payment?", a: ["It falls", "It rises", "It stays the same"], r: 0, e: "The higher the rate, the more heavily it is discounted. That is why rising rates often push down stock and bond prices." },
    ],
  },
  {
    id: "inflation", dauer: 4, titel: "Inflation and the real interest rate",
    kurz: "What matters is what your money can buy, not the number in your account.",
    inhalt: `<p>Inflation means the general price level rises and money loses purchasing power. It is measured with a basket of typical household spending. <mark>At 2% interest and 3% inflation you get poorer every year, even though your balance grows.</mark></p>
<h3>Where inflation comes from</h3>
<ul><li><b>Demand:</b> everyone wants to buy more than can be produced.</li><li><b>Costs:</b> energy, raw materials or wages get more expensive.</li><li><b>Expectations:</b> people who expect rising prices demand higher wages and set higher prices.</li></ul>
<h3>Core inflation</h3>
<p>The news often reports two figures. The core rate leaves out volatile prices such as energy and food and shows the trend better.</p>
<h3>Why not zero?</h3>
<p>The ECB aims for 2% over the medium term. Falling prices (deflation) are dangerous because purchases get postponed and debts weigh more in real terms.</p>`,
    formel: ["Real rate ≈ Nominal rate − Inflation", "exact: (1 + nominal rate) ÷ (1 + inflation) − 1"],
    rechner: {
      titel: "How much purchasing power is left?",
      felder: [["k", "Balance", 1000, 100000, 1000, 10000, "€"], ["z", "Interest on the account", 0, 8, 0.25, 1, "%"], ["i", "Inflation", 0, 10, 0.25, 2.5, "%"], ["n", "Period", 1, 30, 1, 15, "years"]],
      rechne(v) {
        const q = (1 + v.z / 100) / (1 + v.i / 100), real = (j) => v.k * Math.pow(q, j), nom = (j) => v.k * Math.pow(1 + v.z / 100, j), d = real(v.n) - v.k;
        return { werte: [["Account balance", eur(nom(v.n))], ["Purchasing power in today’s money", eur(real(v.n))], ["Real rate per year", pct((q - 1) * 100, 2)]],
          satz: `Your purchasing power ${d < 0 ? "falls" : "grows"} by ${eur(Math.abs(d))}.`,
          chart: { x: "Year", fmt: (y) => eur(y), reihen: [["Account balance", reihe(v.n, nom)], ["Purchasing power", reihe(v.n, real)]] } };
      },
    },
    quiz: [
      { f: "Your savings account pays 2%, inflation is 3.5%. Roughly what is your real rate?", a: ["+5.5%", "+1.5%", "−1.5%"], r: 2, e: "2 − 3.5 = −1.5. You lose purchasing power in real terms." },
      { f: "Who benefits from unexpectedly high inflation?", a: ["Savers with a fixed rate", "Borrowers with a fixed rate", "Nobody"], r: 1, e: "The debt stays the same in nominal terms while prices, and usually wages, rise. In real terms it shrinks." },
    ],
  },
  {
    id: "leitzins", dauer: 6, titel: "Policy rates and monetary policy",
    kurz: "The ECB and the Fed turn one interest rate, and almost every price in the markets reacts.",
    inhalt: `<p>The policy rate sets the terms on which banks deposit money with or borrow from the central bank. Banks pass it on: to savings accounts, loans and mortgages. <mark>Higher rates slow the economy and inflation, lower rates push both up.</mark></p>
<h3>The chain of effects</h3>
<ol><li>The central bank raises the policy rate.</li><li>Loans get more expensive, saving becomes more attractive.</li><li>Households and companies spend less.</li><li>Demand falls, prices rise more slowly.</li></ol>
<p>This takes time: the full effect often arrives only after one to two years.</p>
<h3>Who decides?</h3>
<p>For the euro area the <b>ECB</b>, whose main job is price stability. In the US the <b>Fed</b>, which also aims for maximum employment.</p>
<h3>Why markets react to words</h3>
<p>Expected moves are already in prices. Movement comes from surprises. That is why the press conference often matters more than the decision. “Hawks” lean towards higher rates, “doves” towards lower ones.</p>`,
    formel: ["Policy rate ↑ → loans dearer → demand ↓ → inflation ↓"],
    rechner: {
      titel: "How the rate affects a mortgage",
      felder: [["k", "Loan", 50000, 600000, 10000, 300000, "€"], ["z", "Loan rate", 0.5, 9, 0.1, 3.5, "%"], ["n", "Term until repaid", 5, 35, 1, 25, "years"]],
      rechne(v) {
        const rate = (z) => { const m = z / 1200; return v.k * m / (1 - Math.pow(1 + m, -v.n * 12)); };
        const r = rate(v.z);
        return { werte: [["Monthly payment", eur(r)], ["Total interest", eur(r * 12 * v.n - v.k)], ["Payment at 1 point more", eur(rate(v.z + 1))]],
          satz: `One percentage point more interest costs ${eur(rate(v.z + 1) - r)} extra per month. This is how monetary policy slows demand.` };
      },
    },
    quiz: [
      { f: "Inflation is clearly too high. What does a central bank typically do?", a: ["Cut the policy rate", "Raise the policy rate", "Raise taxes"], r: 1, e: "Higher rates dampen demand. Taxes are decided by government and parliament." },
      { f: "The ECB cuts as expected and the Dax barely moves. Why?", a: ["Stocks don’t care about rates", "The cut was already priced in", "The Dax only reacts to the Fed"], r: 1, e: "Prices contain expectations. Only deviations from them move prices strongly." },
    ],
  },
  {
    id: "konjunktur", dauer: 4, titel: "The business cycle",
    kurz: "The economy grows in waves. Knowing the phase explains why markets are nervous or euphoric.",
    inhalt: `<p>Gross domestic product (GDP) measures the value of all goods and services a country produces. It fluctuates around a long-term trend.</p>
<div class="tabelle"><table><thead><tr><th>Phase</th><th>Economy</th><th>Rates</th><th>Typically in demand</th></tr></thead><tbody>
<tr><td><b>Recovery</b></td><td>Orders and jobs increase</td><td>low</td><td>Stocks, especially cyclicals</td></tr>
<tr><td><b>Boom</b></td><td>Full capacity, prices rise</td><td>rising</td><td>Commodities</td></tr>
<tr><td><b>Slowdown</b></td><td>Companies invest less</td><td>high</td><td>Defensives such as utilities</td></tr>
<tr><td><b>Recession</b></td><td>Output falls, unemployment rises</td><td>falling</td><td>Safe government bonds</td></tr></tbody></table></div>
<p><mark>The stock market usually runs a few months ahead of the economy.</mark> That is why prices often rise while the news is still bad.</p>
<h3>Early and late signals</h3>
<p>Early: the Ifo index, purchasing managers’ indices (above 50 means growth), new orders. Late: unemployment, because companies only lay people off when they have no other choice.</p>
<h3>Limits</h3>
<p>Phases differ in length and are only clearly visible in hindsight. The assets “typically in demand” are tendencies, not a roadmap.</p>`,
    formel: ["GDP = Consumption + Investment + Government spending + (Exports − Imports)", "Technical recession = two consecutive quarters of shrinking GDP"],
    quiz: [
      { f: "Which figure is a leading indicator?", a: ["Unemployment rate", "Purchasing managers’ index", "Last year’s GDP"], r: 1, e: "Purchasing managers notice early whether orders are coming in. Unemployment reacts late." },
      { f: "When do people speak of a technical recession?", a: ["When the Dax falls 20%", "When GDP shrinks for two quarters in a row", "When inflation is negative"], r: 1, e: "A 20% fall on the stock market is called a bear market." },
    ],
  },
  {
    id: "abschluss", dauer: 6, titel: "Balance sheet, income statement and cash flow",
    kurz: "Three tables tell a company’s whole story. You just need to know where to look.",
    inhalt: `<h3>Three perspectives</h3>
<ul><li><b>Balance sheet:</b> a snapshot on the reporting date. The left side shows what the company owns, the right side who it belongs to: owners (equity) or creditors (liabilities).</li>
<li><b>Income statement:</b> the film of the year. Costs, interest and taxes are deducted from revenue step by step.</li>
<li><b>Cash flow statement:</b> shows how much money really flowed.</li></ul>
<p><mark>Profit is partly a matter of opinion, cash in the bank is not.</mark> If a company sells on credit, a profit appears in the books immediately, even if the customer hasn’t paid yet. Profitable companies can go bust this way.</p>
<h3>Terms from the news</h3>
<ul><li><b>EBIT:</b> earnings before interest and taxes, i.e. the result of the actual business.</li><li><b>EBITDA:</b> also before depreciation and amortisation. Always looks better, but ignores the wear of machines.</li><li><b>Free cash flow:</b> what is left after investment, for dividends, paying down debt or acquisitions.</li></ul>
<h3>Warning signs</h3>
<p>Profit rises while operating cash flow falls. Debt grows faster than revenue. “One-off effects” come back every year.</p>`,
    formel: ["Assets = Equity + Liabilities", "EBIT margin = EBIT ÷ Revenue", "Return on equity = Profit ÷ Equity"],
    rechner: {
      titel: "A quick check of a company",
      felder: [["u", "Revenue", 100, 1000, 10, 500, "€m"], ["k", "Operating costs", 50, 1000, 10, 430, "€m"], ["e", "Equity", 50, 600, 10, 200, "€m"], ["s", "Debt", 0, 800, 10, 250, "€m"]],
      rechne(v) {
        const ebit = v.u - v.k, vorSt = ebit - v.s * 0.05, g = vorSt > 0 ? vorSt * 0.7 : vorSt, q = v.e / (v.e + v.s) * 100;
        return { werte: [["EBIT margin", pct(ebit / v.u * 100)], ["Return on equity", pct(g / v.e * 100)], ["Equity ratio", pct(q, 0)]],
          satz: g < 0 ? "The company is making a loss. It eats into equity." : `After interest and taxes, €${zahl(g)}m of revenue remains as profit. More debt instead of equity raises the return, but also the risk.` + " (Assumption: 5% interest on debt, 30% tax)" };
      },
    },
    quiz: [
      { f: "What best shows whether money is really coming in?", a: ["The balance sheet", "The income statement", "The cash flow statement"], r: 2, e: "Only it records actual payments instead of booked income." },
      { f: "What does EBITDA leave out compared with EBIT?", a: ["Taxes", "Depreciation and amortisation", "Staff costs"], r: 1, e: "Taxes and interest are missing from both. EBITDA also leaves out depreciation and amortisation." },
    ],
  },
  {
    id: "kgv", dauer: 5, titel: "P/E ratio and other multiples",
    kurz: "A €20 share can be expensive and a €900 share cheap. The price alone says nothing.",
    inhalt: `<p>The price-to-earnings ratio (P/E) relates the price to the profit. <mark>A P/E of 15 means you pay 15 times the annual profit.</mark> Turned around you get the earnings yield: 1 ÷ 15 is about 6.7%.</p>
<h3>High or low?</h3>
<p>A high P/E usually means investors expect strong growth. A low one can be a bargain or a sign that the market sees falling profits ahead. So only compare within a sector and with the company’s own history.</p>
<h3>Other multiples</h3>
<ul><li><b>P/S</b> (price to sales): for companies without profit.</li><li><b>P/B</b> (price to book): mainly for banks and insurers.</li><li><b>Dividend yield:</b> dividend ÷ price. Very high values often come from a price crash.</li></ul>
<h3>Limits</h3>
<p>With losses the P/E is meaningless. For cyclical companies it often looks low right at the peak, because profit is unusually high then. It ignores debt.</p>`,
    formel: ["P/E = Share price ÷ Earnings per share", "Earnings per share = Annual profit ÷ Number of shares"],
    rechner: {
      titel: "Expensive or cheap?",
      felder: [["p", "Share price", 5, 500, 5, 120, "€"], ["g", "Earnings per share", 0.5, 30, 0.5, 6, "€"], ["w", "Earnings growth per year", -5, 30, 1, 8, "%"], ["d", "Dividend per share", 0, 15, 0.25, 2, "€"]],
      rechne(v) {
        const k = v.p / v.g, k5 = v.p / (v.g * Math.pow(1 + v.w / 100, 5));
        return { werte: [["P/E today", zahl(k)], ["P/E on earnings in 5 years", zahl(k5)], ["Dividend yield", pct(v.d / v.p * 100)]],
          satz: `If earnings grow as assumed, today you pay ${zahl(k5)} times the earnings in five years.` + (v.d > v.g ? " Careful: the dividend is higher than earnings and can’t be paid like this for long." : "") };
      },
    },
    quiz: [
      { f: "Price €80, earnings per share €4. What is the P/E?", a: ["20", "32", "0.05"], r: 0, e: "80 ÷ 4 = 20." },
      { f: "Share A has a P/E of 8, share B a P/E of 30. What is true?", a: ["A is surely the better buy", "The market expects more growth from B", "B is making a loss"], r: 1, e: "A low P/E can also point to expected problems. Without context it is not a buy signal." },
    ],
  },
  {
    id: "dcf", dauer: 7, titel: "The DCF model",
    kurz: "A company is worth all the cash it will generate in the future, in today’s money.",
    inhalt: `<p>DCF stands for discounted cash flow. It is the standard tool of analysts and investment banks and at its core just discounting, as you know it from compound interest.</p>
<h3>In four steps</h3>
<ol><li>Estimate free cash flow for the next five to ten years.</li><li>Discount each amount to today with the cost of capital (WACC).</li><li>For the period after that, set a <b>terminal value</b> with small, permanent growth.</li><li>Add everything up and subtract net debt. That gives the value of equity.</li></ol>
<p><mark>The terminal value often makes up far more than half of the result.</mark> It depends on two assumptions: growth and the discount rate. Move both a little in the calculator and see how much the value jumps.</p>
<h3>Limits</h3>
<p>The model is only as good as its assumptions. Professionals therefore run several scenarios and give a range. A DCF precise to the cent pretends a certainty that doesn’t exist.</p>`,
    formel: ["Value = Σ FCFₜ ÷ (1 + WACC)ᵗ + Terminal value ÷ (1 + WACC)ⁿ", "Terminal value = FCFₙ × (1 + g) ÷ (WACC − g)", "g = perpetual growth, must be lower than the WACC"],
    rechner: {
      titel: "Value a company",
      felder: [["f", "Free cash flow today", 10, 500, 10, 100, "€m"], ["w", "Growth years 1 to 5", -5, 25, 1, 8, "%"], ["z", "Cost of capital (WACC)", 5, 14, 0.25, 8, "%"], ["g", "Perpetual growth afterwards", 0, 3, 0.25, 1.5, "%"]],
      rechne(v) {
        let f = v.f, phase = 0;
        for (let t = 1; t <= 5; t++) { f *= 1 + v.w / 100; phase += f / Math.pow(1 + v.z / 100, t); }
        const end = f * (1 + v.g / 100) / ((v.z - v.g) / 100) / Math.pow(1 + v.z / 100, 5), ges = phase + end;
        return { werte: [["Enterprise value", "€" + zahl(ges, 0) + "m"], ["Value of the first 5 years", "€" + zahl(phase, 0) + "m"], ["Value of the terminal value", "€" + zahl(end, 0) + "m"]],
          satz: `${pct(end / ges * 100, 0)} of the value comes from the time after year 5, the part that is hardest to predict.` };
      },
    },
    quiz: [
      { f: "The WACC rises from 8% to 9%. What happens to the DCF value?", a: ["It falls", "It rises", "It stays the same"], r: 0, e: "Future payments are discounted more heavily. This hits growth companies especially, because their cash lies far in the future." },
      { f: "Which part is usually the largest and most uncertain?", a: ["The cash flow in year one", "The terminal value", "Net debt"], r: 1, e: "The terminal value sums up all years after the forecast in one number." },
    ],
  },
  {
    id: "wacc", dauer: 5, titel: "Cost of capital (WACC)",
    kurz: "Money is never free. The WACC tells you the minimum return a company has to earn.",
    inhalt: `<p>Companies are financed by owners and lenders. Both want something in return. The WACC (weighted average cost of capital) is the average weighted by their shares.</p>
<p><mark>Only projects with a return above the WACC create value.</mark> If a company earns 6% on capital that costs 8%, it destroys value, even if it reports a profit.</p>
<h3>Why equity is more expensive</h3>
<p>Lenders get fixed interest and are paid first in a bankruptcy. Shareholders come last and demand more for that risk. In addition, interest on debt reduces taxes, the so-called tax shield.</p>
<h3>So as much debt as possible?</h3>
<p>No. As debt rises, the risk of bankruptcy grows, and at some point all investors demand more. The calculator keeps the costs fixed and doesn’t show this effect, which is exactly the weakness of the simple formula.</p>`,
    formel: ["WACC = E÷(E+D) × rₑ + D÷(E+D) × r_d × (1 − tax rate)", "E = equity, D = debt (market values)", "rₑ = return required by shareholders, r_d = interest rate on debt"],
    rechner: {
      titel: "Calculate the cost of capital",
      felder: [["a", "Share of equity", 10, 100, 5, 60, "%"], ["e", "Cost of equity", 5, 16, 0.5, 9, "%"], ["f", "Interest rate on debt", 1, 12, 0.25, 5, "%"], ["s", "Tax rate", 0, 40, 1, 30, "%"]],
      rechne(v) {
        const ek = v.a / 100 * v.e, fk = (1 - v.a / 100) * v.f * (1 - v.s / 100);
        return { werte: [["WACC", pct(ek + fk, 2)], ["Contribution of equity", pct(ek, 2)], ["Contribution of debt", pct(fk, 2)]],
          satz: `Every project must return more than ${pct(ek + fk, 2)} to create value.` };
      },
    },
    quiz: [
      { f: "The WACC is 7% and a project returns 5%. What follows?", a: ["It creates value because 5% is positive", "It destroys value", "You can’t tell"], r: 1, e: "Investors could earn 7% elsewhere for the same risk." },
      { f: "Why do shareholders demand a higher return than banks?", a: ["They carry more risk", "They pay more tax", "It is required by law"], r: 0, e: "In a bankruptcy they are paid last, usually nothing at all." },
    ],
  },
  {
    id: "anleihen", dauer: 5, titel: "Bonds: price versus yield",
    kurz: "When rates rise, prices fall. Understand this and you understand half of market reporting.",
    inhalt: `<p>With a bond you lend money to a government or a company. You get a fixed interest payment (coupon) every year and the face value back at the end.</p>
<h3>Why they move in opposite directions</h3>
<p>Your bond pays 3%. Now new ones pay 4%. Nobody will buy yours at full price, so its price falls until it too gives a buyer about 4%. <mark>Price and yield are like the two ends of a seesaw.</mark></p>
<h3>Maturity is leverage</h3>
<p>The longer the maturity, the more strongly the price reacts. The measure for this is called <b>duration</b>: with a duration of 8, one percentage point more interest costs about 8% of the price.</p>
<h3>Default risk</h3>
<p>Rating agencies grade borrowers from AAA to D. From BB+ downwards, they are called high-yield or junk bonds. The yield gap to safe government bonds is called the <b>spread</b> and is a fear gauge.</p>`,
    formel: ["Price = Σ Coupon ÷ (1 + r)ᵗ + Face value ÷ (1 + r)ⁿ", "r = current market rate, n = remaining maturity"],
    rechner: {
      titel: "The rate seesaw",
      felder: [["c", "Bond coupon", 0, 8, 0.25, 3, "%"], ["r", "Current market rate", 0, 10, 0.25, 4, "%"], ["n", "Remaining maturity", 1, 30, 1, 10, "years"]],
      rechne(v) {
        const kurs = (z) => { let s = 100 / Math.pow(1 + z / 100, v.n); for (let t = 1; t <= v.n; t++) s += v.c / Math.pow(1 + z / 100, t); return s; };
        const k = kurs(v.r), d = (kurs(v.r + 1) / k - 1) * 100;
        return { werte: [["Fair price", pct(k, 2)], ["At 1 point more interest", pct(d)], ["Price at 1 point more", pct(kurs(v.r + 1), 2)]],
          satz: Math.abs(k - 100) < 0.005 ? "Coupon equals the market rate: the bond trades exactly at face value." : `The bond pays ${k < 100 ? "less" : "more"} than the market and therefore trades ${k < 100 ? "below" : "above"} 100% of face value.`,
          chart: { x: "Market rate in %", fmt: (y) => pct(y, 1), marker: v.r, reihen: [["Bond price", reihe(20, (i) => i).map(([i]) => [i / 2, kurs(i / 2)])]] } };
      },
    },
    quiz: [
      { f: "The news says: “Yields on German Bunds are rising.” What are their prices doing?", a: ["Rising too", "Falling", "Fixed"], r: 1, e: "A rising yield and a falling price are the same news." },
      { f: "Which bond loses most when rates rise?", a: ["2 years to maturity", "10 years to maturity", "30 years to maturity"], r: 2, e: "You are tied to the old, too-low rate for the longest time." },
    ],
  },
  {
    id: "zinskurve", dauer: 4, titel: "The yield curve",
    kurz: "A single line reveals what the bond market thinks about the economy’s future.",
    inhalt: `<p>Plot the yields of government bonds by maturity and you get the yield curve.</p>
<ul><li><b>Normal (rising):</b> whoever ties up money for longer gets more.</li><li><b>Flat:</b> the market is uncertain, often a transition.</li><li><b>Inverted (falling):</b> short maturities pay more than long ones. The market expects falling rates and therefore often a downturn.</li></ul>
<p><mark>In the US, most recessions of recent decades were preceded by an inverted curve.</mark> The main thing watched is the gap between ten-year and two-year yields.</p>
<h3>Why banks watch it</h3>
<p>Banks borrow short-term and lend long-term. A steep curve gives them a margin, an inverted one squeezes it.</p>
<h3>Limits</h3>
<p>Between signal and recession there were sometimes months, sometimes almost two years, and there were false alarms. Central bank bond purchases also distort the curve.</p>`,
    formel: ["Spread = 10-year yield − 2-year yield", "Spread < 0 → inverted curve"],
    rechner: {
      titel: "Build your yield curve",
      felder: [["a", "2-year yield", 0, 7, 0.1, 4.5, "%"], ["b", "10-year yield", 0, 7, 0.1, 3.9, "%"]],
      rechne(v) {
        const s = v.b - v.a;
        return { werte: [["Spread", zahl(s * 100, 0) + " basis points"], ["Shape of the curve", s < -0.1 ? "inverted" : s <= 0.25 ? "flat" : "normal"]],
          satz: s < -0.1 ? "The market expects falling rates. That counts as a warning sign for the economy." : s <= 0.25 ? "Hardly any premium for long maturities: the market is undecided." : "Long maturities are rewarded with more yield. That is the normal case.",
          chart: { x: "Maturity in years", fmt: (y) => pct(y, 2), reihen: [["Yield (simplified between 2 and 10 years)", reihe(8, (i) => i).map(([i]) => [2 + i, v.a + s * Math.log(1 + i) / Math.log(9)])]] } };
      },
    },
    quiz: [
      { f: "2 years pay 4.8%, 10 years pay 4.1%. What is this called?", a: ["Normal curve", "Inverted curve", "Steep curve"], r: 1, e: "Short pays more than long: spread −70 basis points." },
      { f: "How much are 25 basis points?", a: ["0.25 percentage points", "2.5 percentage points", "25 percent"], r: 0, e: "100 basis points are 1 percentage point. 25 is the usual step size for policy rates." },
    ],
  },
  {
    id: "diversifikation", dauer: 6, titel: "Diversification and portfolio theory",
    kurz: "Spreading reduces risk without making you give up return to the same degree.",
    inhalt: `<p>Harry Markowitz showed in 1952: it matters not only how risky a single investment is, but <mark>how investments move relative to each other</mark>. This interplay is called <b>correlation</b> and ranges from −1 (exactly opposite) to +1 (exactly the same).</p>
<h3>Two kinds of risk</h3>
<ul><li><b>Specific risk:</b> scandal, product flop, bankruptcy. Can be almost eliminated by diversifying.</li><li><b>Market risk:</b> crises hit everyone. Can’t be diversified away.</li></ul>
<h3>Measuring risk</h3>
<p>The measure used is <b>volatility</b>, the fluctuation of returns. The <b>Sharpe ratio</b> divides the excess return over a safe investment by this fluctuation. The higher, the better the risk was paid.</p>
<h3>Limits</h3>
<p>Correlations are not stable. In crashes many assets often fall at the same time, exactly when diversification is needed most. And fluctuation is not the same as permanent loss.</p>`,
    formel: ["σ² = a²σ₁² + b²σ₂² + 2ab × σ₁σ₂ × ρ", "a, b = weights, σ = volatility, ρ = correlation", "Sharpe ratio = (Return − safe rate) ÷ Volatility"],
    rechner: {
      titel: "Mix two investments",
      felder: [["a", "Share of stocks (rest bonds)", 0, 100, 5, 60, "%"], ["s", "Volatility of stocks", 5, 35, 1, 18, "%"], ["t", "Volatility of bonds", 1, 15, 1, 6, "%"], ["k", "Correlation", -1, 1, 0.1, 0.1, ""]],
      rechne(v) {
        const vol = (a) => Math.sqrt(Math.max(0, (a * v.s) ** 2 + ((1 - a) * v.t) ** 2 + 2 * a * (1 - a) * v.s * v.t * v.k));
        const a = v.a / 100, p = vol(a), m = a * v.s + (1 - a) * v.t;
        return { werte: [["Volatility of the mix", pct(p)], ["Without diversification effect", pct(m)], ["Saved by diversifying", zahl(m - p) + " points"]],
          satz: v.k >= 1 ? "With a correlation of 1, diversification does nothing." : "The lower the correlation, the further the curve sags below the simple average.",
          chart: { x: "Share of stocks in %", fmt: (y) => pct(y), marker: v.a, reihen: [["Volatility of the mix", reihe(20, (i) => i).map(([i]) => [i * 5, vol(i / 20)])], ["Without diversification effect", reihe(20, (i) => i).map(([i]) => [i * 5, i / 20 * v.s + (1 - i / 20) * v.t])]] } };
      },
    },
    quiz: [
      { f: "Which mix diversifies best?", a: ["Ten German car stocks", "A global equity ETF with over 1,000 companies", "Two US tech stocks"], r: 1, e: "Ten car stocks all depend on the same sector. The number alone isn’t enough." },
      { f: "Which risk remains even with perfect diversification?", a: ["Market risk", "The risk of an accounting scandal", "None"], r: 0, e: "A global crisis hits almost all companies at once." },
    ],
  },
  {
    id: "capm", dauer: 5, titel: "CAPM: the price of risk",
    kurz: "What is the minimum return you should demand for a given risk?",
    inhalt: `<p>The capital asset pricing model draws the logical conclusion from portfolio theory: specific risks can be diversified away, so the market pays nothing for them. <mark>Only market risk is rewarded, and beta measures it.</mark></p>
<ul><li><b>Beta 1:</b> moves like the market.</li><li><b>Beta 1.5:</b> if the market rises 10%, the stock rises 15% on average. The same applies on the way down.</li><li><b>Beta 0.5:</b> calmer, such as utilities or food.</li></ul>
<h3>Alpha</h3>
<p>If a fund delivers more than the CAPM predicts for its beta, the excess is called alpha. All active managers look for it, and only a few find it consistently.</p>
<h3>What it’s used for</h3>
<p>The CAPM provides the cost of equity for the WACC, which in turn feeds into the DCF model.</p>
<h3>Limits</h3>
<p>Beta comes from the past. Empirically it explains returns only partly, which is why Fama and French added further factors such as company size and valuation.</p>`,
    formel: ["Expected return = safe rate + Beta × (market return − safe rate)"],
    rechner: {
      titel: "What return is appropriate?",
      felder: [["f", "Safe rate", 0, 6, 0.25, 2.5, "%"], ["m", "Expected market return", 3, 12, 0.25, 7.5, "%"], ["b", "Beta of the stock", 0, 2.5, 0.1, 1.3, ""]],
      rechne(v) {
        const e = v.f + v.b * (v.m - v.f);
        return { werte: [["Required return", pct(e, 2)], ["Market risk premium", pct(v.m - v.f, 2)]],
          satz: `If you expect less than ${pct(e, 2)} from the stock, the model says you are not being paid enough for the risk.`,
          chart: { x: "Beta", fmt: (y) => pct(y, 2), marker: v.b, reihen: [["Required return", reihe(25, (i) => i).map(([i]) => [i / 10, v.f + i / 10 * (v.m - v.f)])]] } };
      },
    },
    quiz: [
      { f: "Safe rate 2%, market return 7%, beta 1.2. What return does the CAPM require?", a: ["8%", "8.4%", "9%"], r: 0, e: "2 + 1.2 × (7 − 2) = 8%." },
      { f: "Why doesn’t the CAPM reward specific risks?", a: ["Because they are small", "Because they can be avoided by diversifying", "Because they can’t be measured"], r: 1, e: "The market pays no premium for a risk anyone can get rid of for free." },
    ],
  },
  {
    id: "effizienz", dauer: 5, titel: "Efficient markets",
    kurz: "If all information is already in the price, the market is hard to beat.",
    inhalt: `<p>Eugene Fama’s thesis: thousands of well-informed investors trade on every piece of news immediately. <mark>Prices therefore only change on new information, and new information is by definition unpredictable.</mark></p>
<h3>Three forms</h3>
<ul><li><b>Weak:</b> past prices are in the price. Chart analysis doesn’t help then.</li><li><b>Semi-strong:</b> all public information is in it. Reading annual reports gives no edge.</li><li><b>Strong:</b> even insider knowledge is included. This is considered disproven.</li></ul>
<h3>What follows</h3>
<p>In the long run most active funds trail their benchmark after costs. This gave rise to the idea of cheap index funds (ETFs).</p>
<h3>The objection</h3>
<p>If markets were perfectly efficient, analysis wouldn’t pay, nobody would do it, and markets would no longer be efficient. Realistically: mostly fairly efficient, sometimes badly wrong. Bubbles still happen.</p>`,
    formel: ["Net return = Market return + Alpha − Costs", "Across all investors, average alpha before costs is zero"],
    rechner: {
      titel: "What fees cost",
      felder: [["k", "Amount invested", 1000, 100000, 1000, 20000, "€"], ["r", "Return before costs", 1, 10, 0.5, 6, "%"], ["a", "Costs of a cheap index fund", 0, 1, 0.05, 0.2, "%"], ["b", "Costs of an active fund", 0.5, 3, 0.1, 1.8, "%"], ["n", "Term", 5, 40, 1, 30, "years"]],
      rechne(v) {
        const w = (c) => (j) => v.k * Math.pow((1 + v.r / 100) * (1 - c / 100), j), x = w(v.a)(v.n), y = w(v.b)(v.n);
        return { werte: [["Index fund", eur(x)], ["Active fund", eur(y)], ["Difference", eur(x - y)]],
          satz: "Both funds have the same return before costs here. The gap comes from fees alone.",
          chart: { x: "Year", fmt: (z) => eur(z), reihen: [["Index fund", reihe(v.n, w(v.a))], ["Active fund", reihe(v.n, w(v.b))]] } };
      },
    },
    quiz: [
      { f: "A company reports record profits and the share price falls. What explains this best?", a: ["The market had expected even more", "The stock market is always wrong", "Profits don’t matter for prices"], r: 0, e: "Good news that turns out worse than expected is bad news for the price." },
      { f: "What argues against the strong form of efficiency?", a: ["Index funds are cheap", "Insider knowledge can be used to make profits", "Prices fluctuate"], r: 1, e: "That is exactly why insider trading is banned." },
    ],
  },
  {
    id: "behavioral", dauer: 5, titel: "Behavioral finance",
    kurz: "Your biggest opponent on the stock market sits in front of the screen.",
    inhalt: `<p>Daniel Kahneman and Amos Tversky showed that people systematically deviate from rational decisions. <mark>Losses hurt roughly twice as much as equal gains please.</mark></p>
<h3>The most expensive thinking errors</h3>
<ul><li><b>Loss aversion:</b> losers are held too long, winners sold too early.</li><li><b>Herding:</b> everyone is buying, so I buy too. This is how bubbles form.</li><li><b>Overconfidence:</b> people who trade a lot do worse on average.</li><li><b>Anchoring:</b> “It used to be at €100.” The market doesn’t care about your entry price.</li><li><b>Confirmation bias:</b> we read what supports our opinion.</li></ul>
<h3>Remedies</h3>
<p>Write down rules before things get hectic. Act regularly and automatically instead of on feelings. Actively look for the best counterargument. Check your portfolio less often.</p>
<h3>Losses are not symmetric</h3>
<p>If you lose 50%, you need a 100% gain to get back to zero. Try it out.</p>`,
    formel: ["Gain needed = 1 ÷ (1 − loss) − 1"],
    rechner: {
      titel: "The way back to zero",
      felder: [["v", "Loss", 5, 90, 5, 50, "%"], ["r", "Return per year afterwards", 1, 15, 0.5, 7, "%"]],
      rechne(v) {
        const g = 1 / (1 - v.v / 100) - 1, j = Math.log(1 + g) / Math.log(1 + v.r / 100);
        return { werte: [["Gain needed", pct(g * 100, 0)], ["Time to break even", zahl(j) + " years"]], satz: "Avoiding big losses matters more than catching every gain.",
          chart: { x: "Loss in %", fmt: (y) => pct(y, 0), marker: v.v, reihen: [["Gain needed", reihe(17, (i) => i).map(([i]) => [5 + i * 5, (1 / (1 - (5 + i * 5) / 100) - 1) * 100])]] } };
      },
    },
    quiz: [
      { f: "You don’t sell a stock “because it first has to get back to my purchase price”. What is behind this?", a: ["Diversification", "Loss aversion and anchoring", "Market efficiency"], r: 1, e: "Only the stock’s future matters. A good test question: would you buy it today?" },
      { f: "After a 20% loss, how much gain do you need to get back to zero?", a: ["20%", "25%", "40%"], r: 1, e: "100 becomes 80. From 80 back to 100 is 25%." },
    ],
  },
  {
    id: "wechselkurse", dauer: 5, titel: "Exchange rates and interest rate parity",
    kurz: "Why the dollar and the euro fluctuate and what interest rates have to do with it.",
    inhalt: `<p>An exchange rate is a price. It comes from supply and demand for currencies. If EUR/USD is at 1.10, one euro gets you 1.10 dollars. If the number rises, the euro gets stronger.</p>
<h3>What moves currencies</h3>
<ul><li><b>Interest rates:</b> higher rates attract capital and often strengthen the currency.</li><li><b>Inflation:</b> if a currency loses purchasing power at home, it also depreciates abroad in the long run (purchasing power parity).</li><li><b>Trust:</b> in crises many flee into the dollar or the Swiss franc.</li></ul>
<h3>Interest rate parity</h3>
<p>If dollars pay 5% and euros 3%, it sounds like a free gain. <mark>But the forward rate offsets the interest advantage</mark>, otherwise there would be risk-free profit. Anyone who skips the hedge is betting on the exchange rate. This is called a “carry trade”.</p>
<h3>Who is affected</h3>
<p>A strong euro makes imports and holidays cheaper but hurts exporters. Your ETF on US stocks also moves with the dollar.</p>`,
    formel: ["Forward rate = Spot rate × (1 + i_USD) ÷ (1 + i_EUR)", "Rates in dollars per euro, term one year"],
    rechner: {
      titel: "One-year forward rate",
      felder: [["k", "Dollars per euro today", 0.8, 1.6, 0.01, 1.1, "$"], ["e", "Euro area rate", 0, 8, 0.25, 2.5, "%"], ["u", "US rate", 0, 8, 0.25, 4.5, "%"]],
      rechne(v) {
        const t = v.k * (1 + v.u / 100) / (1 + v.e / 100);
        return { werte: [["Forward rate in 1 year", "$" + zahl(t, 4)], ["Change of the euro", pct((t / v.k - 1) * 100, 2)]],
          satz: Math.abs(v.u - v.e) < 0.001 ? "Same rates, same forward rate." : `The interest advantage of the ${v.u > v.e ? "dollar" : "euro"} is exactly used up by the forward rate.` };
      },
    },
    quiz: [
      { f: "EUR/USD rises from 1.05 to 1.15. What is true?", a: ["The euro has strengthened", "The dollar has strengthened", "US imports get more expensive for Europeans"], r: 0, e: "You get more dollars per euro. US goods become cheaper for you." },
      { f: "The Fed unexpectedly raises rates. What tends to happen?", a: ["The dollar appreciates", "The dollar depreciates", "The euro appreciates"], r: 0, e: "Dollar investments become more attractive, demand for dollars rises." },
    ],
  },
  {
    id: "optionen", dauer: 7, titel: "Options and Black-Scholes",
    kurz: "A right without an obligation has a price. In 1973 people figured out how to calculate it.",
    inhalt: `<p>A <b>call</b> gives you the right to buy a stock at a fixed price (strike), a <b>put</b> the right to sell it. You pay a premium for this. <mark>As a buyer you lose at most the premium, as a seller possibly many times that.</mark></p>
<h3>What they are used for</h3>
<ul><li><b>Hedging:</b> a put works like insurance against falling prices.</li><li><b>Speculation:</b> small stake, big leverage, often total loss.</li></ul>
<h3>What determines the price</h3>
<p>Black and Scholes showed: it doesn’t matter whether the stock will rise. What matters are price, strike, time to expiry, interest rate and above all <b>volatility</b>. More fluctuation makes every option more expensive, because big swings help the buyer and losses are capped.</p>
<p>Conversely, option prices reveal the expected fluctuation. This is how the <b>VIX</b>, Wall Street’s “fear gauge”, is created.</p>
<h3>Limits</h3>
<p>The model assumes constant volatility and no price jumps. Extreme days occur much more often in reality.</p>`,
    formel: ["Call = S × N(d₁) − K × e^(−rT) × N(d₂)", "d₁ = [ln(S÷K) + (r + σ²÷2) × T] ÷ (σ√T),  d₂ = d₁ − σ√T", "S = price, K = strike, T = years, N = normal distribution"],
    rechner: {
      titel: "Price of a call option",
      felder: [["s", "Share price", 50, 150, 1, 100, "€"], ["k", "Strike", 50, 150, 1, 105, "€"], ["t", "Time to expiry", 1, 24, 1, 6, "months"], ["v", "Volatility", 5, 80, 1, 25, "%"], ["r", "Safe rate", 0, 8, 0.25, 2.5, "%"]],
      rechne(v) {
        const T = v.t / 12, s = v.v / 100, r = v.r / 100, w = s * Math.sqrt(T), d1 = (Math.log(v.s / v.k) + (r + s * s / 2) * T) / w;
        const c = v.s * normCdf(d1) - v.k * Math.exp(-r * T) * normCdf(d1 - w);
        return { werte: [["Price of the call", eur(c, 2)], ["Break-even at expiry", eur(v.k + c, 2)], ["Delta", zahl(normCdf(d1), 2)]],
          satz: `If the stock rises by €1, the option gains about ${zahl(normCdf(d1) * 100, 0)} cents. That is the delta.`,
          chart: { x: "Share price at expiry in €", fmt: (y) => eur(y, 2), reihen: [["Profit or loss per share", [...new Set([40, 60, 80, 100, 120, 140, 160, v.k])].sort((a, b) => a - b).map((x) => [x, Math.max(0, x - v.k) - c])]] } };
      },
    },
    quiz: [
      { f: "You buy a call for €3. What is the most you can lose?", a: ["€3", "The whole share price", "Unlimited"], r: 0, e: "You don’t have to exercise the right. Unlimited risk lies with the seller of an uncovered call." },
      { f: "Markets suddenly get very nervous. What happens to option prices?", a: ["They fall", "They rise", "Nothing"], r: 1, e: "Higher expected volatility makes calls and puts more expensive. The VIX jumps up." },
    ],
  },
];
