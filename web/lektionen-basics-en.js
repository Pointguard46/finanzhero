// Short form for new lessons. Quiz: [question, correct answer, [wrong answers], explanation].
// The app shuffles the order of answers every time they are shown.
function L(id, titel, dauer, kurz, inhalt, formel, rechner, quiz) {
  LEKTIONEN.push({ id, titel, dauer, kurz, inhalt, formel, rechner, quiz: quiz.map(([f, gut, schlecht, e]) => ({ f, a: [gut, ...schlecht], r: 0, e })) });
}

L("anlageklassen", "Asset classes at a glance", 6, "Stocks, bonds, funds, property, commodities: what you own in each case and what you are paid for.",
  `<p>Every return is a compensation: for giving up money, for risk, or for not being able to sell. <mark>Anyone who promises high returns without risk is hiding the risk.</mark></p>
<div class="tabelle"><table><thead><tr><th>Class</th><th>What you own</th><th>Income</th><th>Main risk</th></tr></thead><tbody>
<tr><td><b>Money market</b></td><td>Short-term claim</td><td>Interest close to the policy rate</td><td>Inflation</td></tr>
<tr><td><b>Bonds</b></td><td>Loan to a government or company</td><td>Coupon, price change</td><td>Rates, default</td></tr>
<tr><td><b>Stocks</b></td><td>Share of a company</td><td>Dividend, capital gain</td><td>Profits, sentiment</td></tr>
<tr><td><b>Property</b></td><td>Real asset</td><td>Rent, appreciation</td><td>Rates, vacancy, concentration</td></tr>
<tr><td><b>Commodities</b></td><td>Goods or futures</td><td>Price change only</td><td>Economy, politics</td></tr></tbody></table></div>
<h3>Funds and ETFs</h3><p>A fund is not an asset class of its own but a container. An ETF is an exchange-traded fund and usually tracks an index. Fund assets are segregated: if the provider goes bust, they are not part of the insolvency estate.</p>
<h3>The magic triangle</h3><p>Return, safety and liquidity can never all be maximised at once. A savings account is safe and available but pays little. Private investments can pay a lot but tie up money for years.</p>
<h3>Primary and secondary market</h3><p>Money flows to the company only when shares are issued (primary market). On the stock exchange (secondary market) investors trade among themselves. The price still matters to companies, because it determines how expensive new equity is.</p>`,
  ["Expected return = risk-free rate + risk premia", "Premia exist e.g. for maturity, default, equity risk, illiquidity"], null, [
    ["A fund company goes bust. What happens to your ETF holdings?", "They are protected as segregated assets", ["They fall into the insolvency estate", "The stock exchange refunds them"], "Fund assets are held separately. Price losses of the securities inside are still yours to bear."],
    ["You buy a share on the stock exchange. Who gets your money?", "The investor who sells", ["The company", "The market regulator"], "Exchange trading is the secondary market. The company only gets money when new shares are issued."],
    ["What does the illiquidity premium compensate for?", "Not being able to sell at any time", ["Inflation", "Exchange-rate risk"], "That is why investors demand a premium for private equity or property."]]);

L("buchung", "Double-entry bookkeeping", 7, "Debit and credit are not judgements. They are the coordinate system in which every company describes its world.",
  `<p>Every transaction touches at least two accounts. <mark>Total debits always equal total credits.</mark> That keeps the balance sheet equation true at all times.</p>
<h3>The logic</h3><div class="tabelle"><table><thead><tr><th>Account type</th><th>Increase</th><th>Decrease</th></tr></thead><tbody>
<tr><td>Assets</td><td>Debit</td><td>Credit</td></tr><tr><td>Liabilities, equity</td><td>Credit</td><td>Debit</td></tr>
<tr><td>Expenses</td><td>Debit</td><td>Credit</td></tr><tr><td>Income</td><td>Credit</td><td>Debit</td></tr></tbody></table></div>
<h3>Four examples</h3><ul>
<li><b>Machine on credit, €50,000:</b> debit machines, credit bank loan. Both sides of the balance sheet grow, profit stays the same.</li>
<li><b>Sale on account, €10,000:</b> debit receivables, credit revenue. Profit appears, but no cash yet.</li>
<li><b>Customer pays:</b> debit bank, credit receivables. A pure asset swap without profit.</li>
<li><b>Salaries, €4,000:</b> debit staff costs, credit bank. Assets and equity fall.</li></ul>
<h3>From journal entry to financial statements</h3><p>At year end, income and expense accounts are closed via the income statement. Their balance, the profit, ends up in equity. That is how the income statement and balance sheet are linked. We leave out VAT here for simplicity.</p>`,
  ["Assets = Equity + Liabilities", "Journal entry: debit account to credit account", "Closing equity = Opening + Profit − Distributions + Contributions"],
  { titel: "How transactions change the balance sheet", felder: [["e", "Opening equity", 10, 200, 5, 50, "€k"], ["k", "Machine on credit", 0, 200, 5, 50, "€k"], ["u", "Sales on account", 0, 200, 5, 40, "€k"], ["z", "of which already paid", 0, 100, 5, 50, "%"], ["a", "Expenses paid in cash", 0, 200, 5, 25, "€k"]],
    rechne(v) { const g = v.u - v.a, b = v.e + v.u * v.z / 100 - v.a, f = v.u * (1 - v.z / 100); return { werte: [["Profit", "€" + zahl(g) + "k"], ["Bank balance", "€" + zahl(b) + "k"], ["Receivables", "€" + zahl(f) + "k"], ["Balance sheet total", "€" + zahl(v.e + g + v.k + Math.max(0, -b)) + "k"]],
      satz: (b < 0 ? "The account is overdrawn. The amount appears as bank debt on the liabilities side. " : "") + `Equity ${zahl(v.e + g)} + liabilities ${zahl(v.k + Math.max(0, -b))} = assets €${zahl(v.k + f + Math.max(0, b))}k. The balance sheet always balances.` }; } }, [
    ["A company buys goods for €5,000 in cash. What is the entry if they are recorded as inventory?", "Debit inventory, credit cash", ["Debit cash, credit inventory", "Debit expense, credit equity"], "Inventory increases (debit), cash decreases (credit). An expense only arises when the goods are sold."],
    ["A customer pays an old invoice. What happens to profit?", "Nothing", ["It rises", "It falls"], "The income was booked at the time of sale. Now a receivable is just swapped for cash."],
    ["Which entry increases the balance sheet total?", "Buying a machine on credit", ["A receivable is paid", "Repaying a loan from the bank balance"], "Assets and liabilities grow at the same time. Repayment shortens the balance sheet."]]);

L("abgrenzung", "Accrual accounting: depreciation and accruals", 6, "When an expense hits profit is one of the most important questions in accounting.",
  `<p>What counts is not the payment but the economic period it belongs to. <mark>Income counts when the service is delivered, expenses when the benefit is used up.</mark></p>
<h3>Depreciation</h3><p>A machine for €100,000 with ten years of use costs €10,000 of expense per year, even though the money left immediately. Depreciation itself is not a cash outflow. That is why it is added back in the cash flow statement.</p>
<h3>Four accrual cases</h3><div class="tabelle"><table><thead><tr><th>Case</th><th>Example</th><th>Balance sheet item</th></tr></thead><tbody>
<tr><td>Payment before expense</td><td>Insurance paid in advance</td><td>Prepaid expense</td></tr><tr><td>Expense before payment</td><td>Electricity, bill comes later</td><td>Liability</td></tr>
<tr><td>Cash before income</td><td>Annual subscription paid upfront</td><td>Deferred income</td></tr><tr><td>Income before cash</td><td>Sale on account</td><td>Receivable</td></tr></tbody></table></div>
<h3>Provisions</h3><p>If an obligation is probable but its amount or timing is uncertain, for example in a lawsuit, it is estimated and provided for. Judgement is involved here, and this is where analysts look especially closely.</p>
<h3>HGB, UGB, IFRS</h3><p>Germany’s HGB and Austria’s UGB emphasise prudence and creditor protection. IFRS, mandatory for the consolidated accounts of listed EU companies, put decision-useful information for investors first.</p>`,
  ["Straight-line depreciation = (Cost − Residual value) ÷ Useful life", "Book value = Cost − Accumulated depreciation"],
  { titel: "Spending versus expense", felder: [["k", "Purchase price", 10, 500, 10, 100, "€k"], ["r", "Residual value", 0, 30, 5, 10, "% of price"], ["n", "Useful life", 2, 20, 1, 10, "years"]],
    rechne(v) { const a = v.k * (1 - v.r / 100) / v.n; return { werte: [["Depreciation per year", "€" + zahl(a) + "k"], ["Cash outflow in year 1", "€" + zahl(v.k) + "k"], ["Book value after 1 year", "€" + zahl(v.k - a) + "k"]], satz: `In the first year the purchase only hits profit with ${zahl(a / v.k * 100, 0)}% of what leaves the account.`, chart: { x: "Year", fmt: (y) => "€" + zahl(y) + "k", reihen: [["Book value", reihe(v.n, (j) => v.k - a * j)]] } }; } }, [
    ["A streaming service collects €120 in December for an annual subscription starting in January. How much revenue counts in December?", "€0", ["€10", "€120"], "The service only starts in January. Until then the amount sits on the balance sheet as deferred income."],
    ["Machine €60,000, residual value €6,000, 9 years. Straight-line depreciation?", "€6,000", ["€6,667", "€7,333"], "(60,000 − 6,000) ÷ 9 = €6,000."],
    ["Why is depreciation added back in the cash flow?", "It reduces profit, but no cash leaves", ["Because the state refunds it", "Because it is income"], "The money left at the time of purchase and appears there in investing cash flow."]]);

const zonen = (stufen, x) => stufen.reduce((s, [ab, satz], i) => s + Math.max(0, Math.min(x, (stufen[i + 1] || [Infinity])[0]) - ab) * satz, 0);
// German tax schedule 2026: the marginal rate rises linearly in two zones, the tax is the area underneath
function estDE(x) {
  const lin = (a, b, g0, g1) => { const u = Math.max(0, Math.min(x, b) - a), g = g0 + (g1 - g0) * u / (b - a); return u * (g0 + g) / 2; };
  return lin(12348, 17799, 0.14, 0.2397) + lin(17799, 69878, 0.2397, 0.42) + Math.max(0, Math.min(x, 277825) - 69878) * 0.42 + Math.max(0, x - 277825) * 0.45;
}
const estAT = (x) => zonen([[0, 0], [13539, 0.2], [21992, 0.3], [36458, 0.4], [70365, 0.48], [104859, 0.5], [1e6, 0.55]], x);

L("einkommensteuer", "Income tax: marginal and average rate", 7, "Earning more never leaves you with less net pay because of a higher tax rate. Here you see why.",
  `<p>What is taxed is not your salary but your <b>taxable income</b>: earnings minus work-related or business expenses, special expenses and other deductions.</p>
<h3>Two rates that are often confused</h3><ul><li><b>Marginal rate:</b> tax on the next euro earned.</li><li><b>Average rate:</b> total tax divided by total income.</li></ul>
<p><mark>A higher rate only ever applies to the part above the threshold.</mark> So with income tax, more gross always means more net.</p>
<h3>Germany and Austria (2026)</h3><ul><li><b>Germany:</b> tax-free up to €12,348. Then the marginal rate rises gradually from 14% to 42% (from €69,879), 45% from €277,826.</li><li><b>Austria:</b> tax-free up to €13,539. Then fixed brackets: 20, 30, 40, 48 and 50%, temporarily 55% above €1m.</li></ul>
<h3>Why the marginal rate matters for decisions</h3><p>A deductible expense of €1,000 saves €400 at a 40% marginal rate. A <b>deduction from income</b> therefore works differently depending on income, a <b>credit against tax</b> the same for everyone.</p>
<p class="leise klein">As of the 2026 schedule for single taxpayers, without solidarity surcharge, church tax, social security and tax credits. Changes are planned for 2027. Check current figures with the finance ministry.</p>`,
  ["Average rate = Tax ÷ Taxable income", "Tax saving = Deduction × Marginal rate"],
  { titel: "Germany and Austria compared", felder: [["x", "Taxable income", 10000, 200000, 1000, 50000, "€"], ["a", "Additional deduction", 0, 10000, 250, 1000, "€"]],
    rechne(v) { const p = reihe(20, (i) => i).map(([i]) => 10000 * i || 1); const d = estDE(v.x), o = estAT(v.x), n = Math.max(0, v.x - v.a); return { werte: [["Tax in Germany", `${eur(d)} (${pct(d / v.x * 100)})`], ["Tax in Austria", `${eur(o)} (${pct(o / v.x * 100)})`], ["Saving from deduction", `DE ${eur(d - estDE(n))}, AT ${eur(o - estAT(n))}`]], satz: "The percentages are average rates. Social security is missing, so the comparison doesn’t show where more net pay remains.", chart: { x: "Income in €k", fmt: (y) => pct(y), marker: v.x / 1000, reihen: [["Average rate DE", p.map((x) => [Math.round(x / 1000), estDE(x) / x * 100])], ["Average rate AT", p.map((x) => [Math.round(x / 1000), estAT(x) / x * 100])]] } }; } }, [
    ["A pay rise moves you into a higher tax bracket. What applies?", "Only the part above the threshold is taxed more", ["Your whole income is taxed more", "You keep less net than before"], "That is the principle of bracket or marginal taxation."],
    ["Your marginal rate is 42%, your average rate 28%. How much does a €500 deduction save?", "€210", ["€140", "€500"], "For additional deductions the marginal rate counts: 500 × 42% = €210."],
    ["What relieves all taxpayers by the same amount, provided they pay enough tax?", "A credit against tax", ["A deduction from income", "A higher top rate"], "The value of a deduction from income depends on your personal marginal rate."]]);

L("kapitalertrag", "Taxes on interest, dividends and capital gains", 6, "The return that counts is the one after tax. And the timing of the tax is worth money in itself.",
  `<h3>The basic rules</h3><div class="tabelle"><table><thead><tr><th></th><th>Germany</th><th>Austria</th></tr></thead><tbody>
<tr><td><b>Rate</b></td><td>25% flat withholding tax + 5.5% solidarity surcharge on it = 26.375%, plus church tax if applicable</td><td>27.5% KESt, 25% on interest from bank deposits</td></tr>
<tr><td><b>Allowance</b></td><td>Saver’s allowance €1,000, couples €2,000</td><td>no comparable general allowance</td></tr>
<tr><td><b>For low incomes</b></td><td>“Günstigerprüfung” (taxed at the lower personal rate)</td><td>option for standard taxation</td></tr></tbody></table></div>
<p>Domestic banks usually withhold the tax automatically. With foreign brokers you often have to handle it yourself.</p>
<h3>The tax deferral effect</h3><p><mark>Unrealised capital gains are usually only taxed when you sell. Until then, the money owed to the state keeps working for you too.</mark> Anyone who reshuffles every year loses this advantage.</p>
<h3>Funds have their own rules</h3><p>In Germany, accumulating funds are charged an annual advance lump sum (Vorabpauschale), and for equity funds 30% of income is tax-free (partial exemption). In Austria, deemed distributed income is taxed annually, and “reporting fund” status matters.</p>
<h3>Losses and withholding tax</h3><p>Losses reduce gains, with restrictions depending on country and type of investment. On foreign dividends the other country often withholds tax as well. Double taxation treaties ensure that part of it is credited or refunded.</p>
<p class="leise klein">As of 2026, simplified and without guarantee. This is not a substitute for tax advice.</p>`,
  ["Net return = Gross return × (1 − tax rate), if taxed annually", "Final value with tax at the end = K × [(1 + r)ⁿ − ((1 + r)ⁿ − 1) × s]"],
  { titel: "Taxed every year or only at the end?", felder: [["k", "Investment", 1000, 100000, 1000, 10000, "€"], ["r", "Return", 1, 12, 0.5, 7, "%"], ["s", "Tax rate", 0, 35, 0.5, 26.5, "%"], ["n", "Term", 1, 40, 1, 25, "years"]],
    rechne(v) { const r = v.r / 100, s = v.s / 100, ende = (n) => v.k * ((1 + r) ** n - ((1 + r) ** n - 1) * s), jahr = (n) => v.k * (1 + r * (1 - s)) ** n; return { werte: [["Tax only at the end", eur(ende(v.n))], ["Tax every year", eur(jahr(v.n))], ["Advantage of deferral", eur(ende(v.n) - jahr(v.n))]], satz: "Same return, same tax rate. The difference comes only from timing. Allowances are not included.", chart: { x: "Year", fmt: (y) => eur(y), reihen: [["Tax at the end", reihe(v.n, ende)], ["Tax every year", reihe(v.n, jahr)]] } }; } }, [
    ["Why does holding for a long time help with taxes?", "The tax is deferred and the money keeps compounding", ["The tax rate falls every year", "Capital gains expire"], "With appreciating assets that aren’t taxed every year, more capital stays invested."],
    ["Germany, single, €1,400 interest, no other investment income. How much is taxable?", "€400", ["€1,400", "€0"], "€1,000 stays tax-free thanks to the saver’s allowance."],
    ["What does a double taxation treaty govern?", "How two countries may tax the same income", ["The exchange rate for taxes", "The policy rate"], "This is how withholding tax on foreign dividends is partly credited, for example."]]);

L("unternehmenssteuer", "Corporate tax and VAT", 6, "How much of a company’s profit reaches the owner shapes the choice of legal form and financing.",
  `<h3>Taxes on profit</h3><ul><li><b>Germany:</b> corporations pay 15% corporate income tax plus a 5.5% solidarity surcharge on it (15.825%) and trade tax depending on the municipality. Together this is usually around 30%. From 2028 the corporate tax rate is legislated to fall step by step to 10% in 2032.</li><li><b>Austria:</b> 23% corporate income tax, no trade tax.</li></ul>
<h3>Two levels</h3><p>When a GmbH or AG pays out profits, the owner also pays tax on the dividend. <mark>Interest on debt, by contrast, generally already reduces the company’s profit.</mark> That is where the tax advantage of debt comes from, which you find again in the WACC and in capital structure. Interest barrier rules limit it.</p>
<p>Partnerships and sole proprietors pay no corporate tax themselves; their profit is taxed at the owners with income tax.</p>
<h3>VAT</h3><p>It is normally 19% in Germany and 20% in Austria. Companies deduct the input VAT they have paid and only pass on the difference. For them it is a pass-through item; economically the end customer bears it. That is why revenue in the income statement is shown net.</p>
<h3>Tax accounts and financial accounts</h3><p>Taxable profit often differs from reported profit, for example due to faster depreciation. This gives rise to deferred taxes, a core topic in the Accounting folder.</p>`,
  ["Trade tax = Profit × 3.5% × Municipal multiplier", "Total burden on distribution = 1 − (1 − t_company) × (1 − t_dividend)", "VAT payable = Output VAT − Input VAT"],
  { titel: "What reaches the owner", felder: [["g", "Profit before tax", 10000, 1000000, 10000, 100000, "€"], ["h", "Trade tax multiplier (DE)", 200, 600, 10, 410, "%"], ["q", "Payout", 0, 100, 5, 100, "%"]],
    rechne(v) { const tDE = 0.15825 + 0.035 * v.h / 100, f = (t, d) => v.g * (1 - t) * (1 - v.q / 100 * d), a = f(tDE, 0.26375), b = f(0.23, 0.275); return { werte: [["Corporate tax Germany", pct(tDE * 100, 1)], ["After all taxes DE", eur(a)], ["Corporate tax Austria", pct(23, 1)], ["After all taxes AT", eur(b)]], satz: `Total burden: ${pct((1 - a / v.g) * 100)} in Germany, ${pct((1 - b / v.g) * 100)} in Austria. Simplified, without allowances, add-backs and church tax.` }; } }, [
    ["Corporate tax 30%, dividend tax 25%. What is the total burden with a full payout?", "47.5%", ["55%", "27.5%"], "1 − 0.70 × 0.75 = 47.5%. The second tax only applies to what is left."],
    ["Who bears VAT economically?", "The end consumer", ["Every company in the supply chain in full", "The shareholders"], "Companies entitled to deduct input VAT just pass it on."],
    ["Why does debt get favourable tax treatment?", "Interest reduces taxable profit", ["Loans are tax-free income", "Banks pay no taxes"], "Dividends, by contrast, are paid out of profit that has already been taxed."]]);
