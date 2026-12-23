"""Kurzer Ausblick zu Meldungen: feste Regeln statt KI, daher kostenlos.

Die Texte beschreiben allgemeine Zusammenhänge und nennen beide Richtungen, weil ein
Suchmuster nicht sicher erkennt, ob etwas steigt, fällt oder nur diskutiert wird.
Die erste passende Regel gewinnt: zuerst im Titel, danach im Anreißer. Spezielles steht oben.
"""
import re

REGELN = [
    ("boerse", r"\bdax (im|schlie|aktuell|start)|us-börsen|wall street|marktbericht",
     "Steigende Kurse zeigen Zuversicht und erleichtern Firmen die Finanzierung. Fallen sie länger, können Investitionen und Konsum leiden. Einzelne Börsentage sagen über die Wirtschaft aber wenig aus."),
    ("zinskurve", r"zinskurve|yield curve|zinsstruktur",
     "Liegen kurzfristige Zinsen über den langfristigen, erwarten Anleger oft eine schwächere Wirtschaft. Eine steilere Kurve hilft dagegen den Banken und kann auf mehr Wachstum oder Inflation hindeuten."),
    ("exportkontrolle", r"sanktion|sanction|exportbeschränk|exportkontroll|export control|blacklist|handelsverbot",
     "Betroffene Firmen könnten Absatzmärkte oder Zulieferer verlieren. Lieferketten müssten umgebaut werden, was Produkte verteuern kann, während Konkurrenten aus anderen Ländern profitieren könnten."),
    ("zoll", r"\bzoll|\bzölle|strafzoll|tariff|handelsstreit|handelskrieg|trade war|handelsabkommen|trade deal",
     "Höhere Zölle verteuern Importe und belasten Exporteure, was Preise treiben und Wachstum bremsen kann. Werden Handelshürden abgebaut, wirkt es umgekehrt. Deutschland ist als Exportland besonders betroffen."),
    ("loehne", r"\blöhne|\blohn|tarifabschluss|tarifstreit|tarifverhandl|gehälter|mindestlohn|reallohn|\bwages?\b|\bstreik|\bstrikes?\b",
     "Höhere Löhne stärken die Kaufkraft und damit den Konsum. Für Firmen steigen die Kosten, und geben sie diese weiter, bleibt die Inflation hartnäckiger. Darauf achtet auch die EZB."),
    ("zins", r"leitzins|zinsentscheid|zinssenk|zinserh|zinspause|\bzins|interest rate|rate cut|rate hike|\brates\b|geldpolitik|monetary policy|dot plot",
     "Höhere Zinsen verteuern Kredite und bremsen Investitionen, Hausbau und Konsum. Niedrigere Zinsen entlasten Schuldner und stützen oft die Börsen, können aber die Inflation wieder anfachen."),
    ("inflation", r"inflation|teuerung|verbraucherpreis|consumer price",
     "Hohe Inflation schmälert die Kaufkraft und spricht für höhere Zinsen. Lässt sie nach, können Haushalte mehr ausgeben, und die Notenbanken bekommen Spielraum für Zinssenkungen."),
    ("bankkrise", r"bankenkrise|bankpleite|bank failure|banking crisis|bank run",
     "Gerät eine Bank in Not, vergeben oft auch andere Banken vorsichtiger Kredite. Das kann Investitionen bremsen. Entscheidend ist, ob Aufsicht und Notenbank das Vertrauen schnell sichern."),
    ("digitalgeld", r"digitaler euro|digitalen euro|digital euro|\bwero\b|paypal|bezahldienst|kartenzahl|mastercard",
     "Ein starkes europäisches Bezahlsystem könnte die Abhängigkeit von US-Anbietern verringern. Für Händler könnte mehr Wettbewerb niedrigere Gebühren bedeuten, für Banken neue Einnahmen oder neue Konkurrenz."),
    ("krypto", r"bitcoin|krypto|\bcrypto\b|cryptocurr|ethereum|stablecoin",
     "Kryptokurse reagieren stark auf Risikofreude, Zinsen und Regulierung. Auf die Realwirtschaft wirken sie bisher begrenzt. Je enger Banken und Fonds damit verflochten sind, desto eher könnten Einbrüche dort ankommen."),
    ("energie", r"ölpreis|\boil\b|\bopec|gaspreis|\berdgas|strompreis|spritpreis|benzin|energiepreis|energy price|energy bill|gas bill|\bbrent\b|crude",
     "Teurere Energie erhöht Kosten für Industrie, Verkehr und Haushalte und kann die Inflation antreiben. Sinkende Preise entlasten Verbraucher und energieintensive Branchen wie Chemie, belasten aber Förderländer."),
    ("gold", r"goldpreis|\bgold\b|silberpreis",
     "Gold gilt als Zuflucht in unsicheren Zeiten. Ein steigender Preis kann auf Sorgen oder sinkende Realzinsen hindeuten, ein fallender auf mehr Zuversicht oder attraktivere Zinsen bei Anleihen."),
    ("waehrung", r"wechselkurs|devisen|\byen\b|currency|euro-kurs|eurokurs|dollarkurs|starker euro|schwacher euro",
     "Ein stärkerer Euro macht Importe und Energie günstiger, erschwert aber Exporte. Ein schwächerer Euro hilft Exporteuren und kann die Inflation über teurere Einfuhren erhöhen."),
    ("rating", r"\brating|moody|\bfitch\b|bonität|kreditwürdig",
     "Eine schlechtere Bonität verteuert neue Schulden, sodass weniger Geld für Investitionen bleibt. Eine bessere senkt die Finanzierungskosten. Bei großen Schuldnern kann das auf ganze Branchen oder Länder ausstrahlen."),
    ("pleite", r"insolven|bankrupt|\bpleite|zahlungsunfähig",
     "Eine Insolvenz trifft neben Beschäftigten auch Zulieferer und Kreditgeber. Einzelfälle verkraftet die Wirtschaft meist gut. Häufen sie sich in einer Branche, ist das ein Warnsignal für die Konjunktur."),
    ("jobs", r"stellenabbau|entlass|layoff|job cuts|arbeitslos|unemployment|arbeitsmarkt|payrolls|beschäftigte|jobsuche|fachkräfte|kurzarbeit",
     "Sichere Arbeitsplätze stützen Konsum und Steuereinnahmen. Gehen viele Stellen verloren, sparen Haushalte eher, und der Abschwung kann sich verstärken. Ein sehr knapper Arbeitsmarkt treibt dagegen die Löhne."),
    ("ruestung", r"rüstung|panzer|\bdefen[cs]e\b|drohnenbau|bundeswehr|\bknds\b|rheinmetall",
     "Höhere Rüstungsausgaben bringen der Industrie Aufträge und Arbeitsplätze. Sie belasten aber den Staatshaushalt und binden Fachkräfte und Material, die in anderen Branchen fehlen könnten."),
    ("immobilien", r"immobilien|wohnungsbau|baugenehm|\bmieten?\b|hauspreis|real estate|\bhousing\b|mortgage|bauzins|baufinanz|baubranche",
     "Am Bau hängen viele Branchen, vom Handwerk bis zur Bank. Mehr Neubau stützt die Konjunktur und dämpft langfristig Mieten. Hohe Zinsen und Baukosten bremsen ihn, wodurch Wohnraum knapp bleibt."),
    ("auto", r"volkswagen|\bvw\b|\bbmw\b|mercedes|autobau|autobranche|autoindustrie|autohersteller|e-auto|elektroauto|carmaker|electric vehicle|\btesla\b",
     "Die Autoindustrie gehört zu Deutschlands wichtigsten Arbeitgebern. Schwächelt sie, spüren das auch Zulieferer und ganze Regionen. Gelingt der Umstieg auf E-Autos, sichert das Wertschöpfung, der Druck aus China bleibt aber hoch."),
    ("chips", r"nvidia|micron|halbleiter|semiconductor|\bchips?\b|künstliche intelligenz|\bki\b|\bki-|\bai\b|openai|rechenzentr|data cent",
     "Investitionen in KI und Chips stützen derzeit Wachstum und Börsen und könnten die Produktivität erhöhen. Bleiben die erhofften Gewinne aus, drohen Kursverluste und weniger Investitionen in der ganzen Branche."),
    ("boersengang", r"börsengang|\bipo\b",
     "Viele Börsengänge zeigen meist, dass Anleger zuversichtlich sind. Firmen bekommen so Geld für Wachstum. Werden sie abgesagt, deutet das auf Vorsicht am Markt hin und erschwert die Finanzierung."),
    ("uebernahme", r"übernahme|übernimmt|takeover|merger|acquir|acquisition|\bfusion|mehrheit an|eigentümeranteil|beteiligung",
     "Ein Zusammenschluss kann Kosten senken und Firmen international stärken. Er kann aber auch Stellen kosten und den Wettbewerb verringern, was Preise steigen lässt. Deshalb prüfen oft Kartellbehörden."),
    ("kartell", r"kartell|cartel|antitrust|monopol|wettbewerbshüter|competition authority",
     "Mehr Wettbewerb führt meist zu niedrigeren Preisen und mehr Auswahl. Strafen oder Auflagen können die betroffenen Firmen belasten und kleineren Konkurrenten Chancen eröffnen."),
    ("staatsfinanzen", r"defizit|bundeshaushalt|staatshaushalt|staatsschuld|schuldenbremse|haushaltsdefizit|sondervermögen|neuverschuldung|national debt|government borrowing|deficit",
     "Mehr Staatsausgaben können die Konjunktur kurzfristig anschieben. Wachsen die Schulden schneller als die Wirtschaft, steigen Zinslast und Risiko. Sparen entlastet den Haushalt, bremst aber zunächst das Wachstum."),
    ("steuern", r"\bsteuer|steuergesetz|steuerreform|\btax(es)?\b",
     "Niedrigere Steuern lassen Haushalten und Firmen mehr Geld für Konsum und Investitionen, dem Staat fehlen aber Einnahmen. Höhere Steuern wirken umgekehrt. Wichtig ist, wen die Änderung trifft."),
    ("vorsorge", r"altersvorsorge|\brente|pension",
     "Fließt mehr Vorsorgegeld an den Kapitalmarkt, kommen Firmen leichter an Geld. Wer fürs Alter spart, konsumiert heute weniger. Eine alternde Gesellschaft belastet zugleich Beitragszahler und Staatshaushalt."),
    ("infrastruktur", r"infrastruktur|deutsche bahn|schienen|autobahn|stromnetz",
     "Investitionen in Netze und Verkehrswege bringen der Bauwirtschaft Aufträge und machen den Standort langfristig produktiver. Fehlen Fachkräfte, kann ein Teil des Geldes in höheren Preisen verpuffen."),
    ("konsum", r"einzelhandel|weihnachtsgeschäft|konsum|retail|shop sales|black friday|verbraucherstimmung|consumer spending",
     "Der private Konsum macht gut die Hälfte der deutschen Wirtschaftsleistung aus. Kaufen die Menschen mehr, stützt das Handel und Jobs. Sparen sie aus Unsicherheit, fehlt der Konjunktur ein wichtiger Antrieb."),
    ("handel", r"\bexport|\bimport(e|en|s)?\b|außenhandel|deutscher handel|\btrade\b(?! republic)",
     "Wachsende Exporte lasten Fabriken aus und sichern Arbeitsplätze. Neue Handelspartner machen unabhängiger von einzelnen Ländern. Lässt die Nachfrage im Ausland nach, trifft das Deutschland besonders schnell."),
    ("rohstoffe", r"rohstoff|seltene erden|rare earth|critical mineral|lithium",
     "Viele Industrien hängen von importierten Rohstoffen ab. Werden sie knapp oder teuer, steigen Produktionskosten und Preise. Eigene Förderung und Recycling machen unabhängiger, kosten aber zunächst Geld."),
    ("krieg", r"\bkrieg|-krieg|\bwar\b|waffenruhe|ceasefire|angriff|attacks",
     "Konflikte können Energie und Transport verteuern und Firmen bei Investitionen zögern lassen. Anleger suchen dann oft sichere Anlagen. Entspannt sich die Lage, lassen Risikoaufschläge meist wieder nach."),
    ("konjunktur", r"rezession|recession|konjunktur|\bbip\b|\bgdp\b|wachstum\b|\bifo\b|wirtschaftsleistung|economic growth",
     "Wächst die Wirtschaft, steigen meist Gewinne, Beschäftigung und Steuereinnahmen. Schwächelt sie, investieren Firmen weniger, und Rufe nach Zinssenkungen oder staatlicher Hilfe werden lauter."),
    ("notenbank", r"\bezb\b|\becb\b|\bfed\b|federal reserve|notenbank|zentralbank|central bank|bundesbank|lagarde",
     "Signale der Notenbanken beeinflussen Kredite, Sparzinsen, Wechselkurse und Aktien. Wichtig ist, ob sich dadurch die Erwartungen an die nächsten Zinsschritte ändern."),
    ("anleihen", r"anleihe|\bbonds?\b|treasur|rendite",
     "Steigende Anleiherenditen verteuern Kredite für Staaten, Firmen und Häuslebauer und machen Aktien weniger attraktiv. Sinkende Renditen entlasten, können aber auch Sorge um das Wachstum ausdrücken."),
    ("boerse", r"\bdax\b|b[öo]rse|aktie|wall street|stock|nasdaq|s&p 500|\bdow\b|\betf|shares|rallye",
     "Steigende Kurse zeigen Zuversicht und erleichtern Firmen die Finanzierung. Fallen sie länger, können Investitionen und Konsum leiden. Einzelne Börsentage sagen über die Wirtschaft aber wenig aus."),
    ("zahlen", r"quartal|earnings|umsatz|revenue|gewinnwarnung|\bgewinn|\bprofit",
     "Firmenzahlen zeigen früh, wie es um Nachfrage und Kosten steht. Gute Ergebnisse ermöglichen Investitionen und neue Stellen. Enttäuschen mehrere Firmen einer Branche, deutet das auf einen breiteren Abschwung hin."),
    ("bank", r"\bbank\b|\bbanken\b|sparkasse",
     "Banken versorgen Firmen und Haushalte mit Krediten. Geht es ihnen gut, fließt Geld leichter in Investitionen. Werden sie vorsichtiger oder strenger reguliert, kann das die Kreditvergabe bremsen."),
]
REGELN = [(name, re.compile(muster), text) for name, muster, text in REGELN]

# Auffangtexte, wenn das Thema feststeht, aber keine Regel passt
THEMEN = {"Zinsen & Notenbanken": "notenbank", "Börse": "boerse", "Konjunktur": "konjunktur", "Krypto": "krypto"}
TEXTE = {name: text for name, _, text in REGELN}
EINZELFALL = ("Zunächst eher eine Einzelmeldung. Für die Gesamtwirtschaft wird sie erst wichtig, wenn Aufträge, Arbeitsplätze "
              "oder Investitionen in größerem Umfang betroffen sind.")
TEXTE_THEMA = {
    "Unternehmen": EINZELFALL,
    "Rohstoffe & Währungen": "Rohstoffpreise und Wechselkurse bestimmen mit, was Produktion und Importe kosten. Steigen diese Kosten, geraten Gewinne unter Druck oder Preise ziehen an. Sinken sie, entlastet das Firmen und Verbraucher.",
}


def ausblick(titel, text, thema, weich=False):
    """Liefert (Regelname, Ausblick) oder (None, None), wenn kein Wirtschaftsbezug erkennbar ist.

    weich: Ratgeber und Vermischtes, dort wären die Wirtschaftsregeln irreführend.
    """
    if thema == "Sonstiges":
        return None, None
    if weich:
        return "einzelfall", EINZELFALL
    for feld in (titel.lower(), text.lower()):
        for name, muster, satz in REGELN:
            if muster.search(feld):
                return name, satz
    if thema in THEMEN:
        return THEMEN[thema], TEXTE[THEMEN[thema]]
    return "thema", TEXTE_THEMA.get(thema)


# Englische Fassungen, gleicher Schlüssel wie oben
TEXTE_EN = {
    "boerse": "Rising prices signal confidence and make it easier for companies to raise money. If they fall for longer, investment and spending can suffer. Single trading days say little about the economy, though.",
    "zinskurve": "When short-term rates are above long-term ones, investors often expect a weaker economy. A steeper curve helps banks and can point to more growth or inflation.",
    "exportkontrolle": "Affected companies could lose markets or suppliers. Supply chains would have to be rebuilt, which can make products more expensive, while competitors from other countries could benefit.",
    "zoll": "Higher tariffs make imports more expensive and hurt exporters, which can push up prices and slow growth. Removing trade barriers works the other way. Export-heavy economies like Germany are hit hardest.",
    "loehne": "Higher wages boost purchasing power and spending. Costs rise for companies, and if they pass them on, inflation stays stubborn. Central banks watch this closely.",
    "zins": "Higher rates make loans more expensive and slow investment, housing and consumption. Lower rates ease the burden on borrowers and often support stock markets, but can revive inflation.",
    "inflation": "High inflation erodes purchasing power and argues for higher rates. When it eases, households can spend more and central banks gain room to cut rates.",
    "bankkrise": "When one bank is in trouble, other banks often lend more cautiously too. That can slow investment. What matters is whether regulators and the central bank restore confidence quickly.",
    "digitalgeld": "A strong European payment system could reduce dependence on US providers. For merchants, more competition could mean lower fees; for banks, new income or new rivals.",
    "krypto": "Crypto prices react strongly to risk appetite, interest rates and regulation. So far their effect on the real economy is limited. The more banks and funds are tied in, the more likely a crash spreads.",
    "energie": "More expensive energy raises costs for industry, transport and households and can fuel inflation. Falling prices relieve consumers and energy-intensive sectors like chemicals, but hurt producing countries.",
    "gold": "Gold is seen as a safe haven in uncertain times. A rising price can signal worries or falling real rates; a falling one more confidence or more attractive bond yields.",
    "waehrung": "A stronger euro makes imports and energy cheaper but hurts exports. A weaker euro helps exporters and can raise inflation through pricier imports.",
    "rating": "A weaker credit rating makes new debt more expensive, leaving less money for investment. A better one lowers funding costs. For large borrowers this can spill over to whole sectors or countries.",
    "pleite": "An insolvency hits suppliers and lenders as well as employees. The economy usually copes with single cases. If they pile up in one sector, it is a warning sign for the economy.",
    "jobs": "Secure jobs support spending and tax revenue. If many jobs are lost, households save more and a downturn can deepen. A very tight labour market, on the other hand, pushes up wages.",
    "ruestung": "Higher defence spending brings orders and jobs to industry. But it strains public budgets and ties up skilled workers and materials that other sectors may lack.",
    "immobilien": "Many sectors depend on construction, from trades to banks. More building supports the economy and eases rents in the long run. High rates and building costs slow it, keeping housing scarce.",
    "auto": "The car industry is one of Germany's biggest employers. When it struggles, suppliers and whole regions feel it. A successful shift to electric cars secures value creation, but pressure from China remains high.",
    "chips": "Investment in AI and chips is currently supporting growth and stock markets and could raise productivity. If the hoped-for profits fail to appear, prices could fall and investment across the sector could shrink.",
    "boersengang": "Many IPOs usually show that investors are confident, and companies get money to grow. Cancelled listings point to caution in the market and make funding harder.",
    "uebernahme": "A merger can cut costs and strengthen companies internationally. But it can also cost jobs and reduce competition, which lets prices rise. That is why competition authorities often review deals.",
    "kartell": "More competition usually means lower prices and more choice. Fines or conditions can weigh on the companies affected and open opportunities for smaller rivals.",
    "staatsfinanzen": "More government spending can boost the economy in the short term. If debt grows faster than the economy, interest costs and risk rise. Austerity eases the budget but slows growth at first.",
    "steuern": "Lower taxes leave households and companies more money to spend and invest, but the state loses revenue. Higher taxes work the other way. What matters is who the change affects.",
    "vorsorge": "When more retirement savings flow into capital markets, companies find it easier to raise money. Saving for old age means spending less today. An ageing society also strains contributors and public budgets.",
    "infrastruktur": "Investment in networks and transport brings orders to construction and makes the economy more productive in the long run. If skilled workers are short, part of the money may vanish into higher prices.",
    "konsum": "Private consumption makes up well over half of economic output. When people buy more, it supports retail and jobs. If they save out of uncertainty, the economy loses an important driver.",
    "handel": "Growing exports keep factories busy and secure jobs. New trading partners reduce dependence on single countries. When foreign demand weakens, export-heavy economies feel it quickly.",
    "rohstoffe": "Many industries depend on imported raw materials. If they become scarce or expensive, production costs and prices rise. Domestic mining and recycling reduce dependence but cost money at first.",
    "krieg": "Conflicts can make energy and transport more expensive and make companies hesitate to invest. Investors then often seek safe assets. When tensions ease, risk premiums usually fall again.",
    "konjunktur": "When the economy grows, profits, employment and tax revenue usually rise. When it weakens, companies invest less, and calls for rate cuts or government support grow louder.",
    "notenbank": "Central bank signals affect loans, savings rates, exchange rates and stocks. What matters is whether they change expectations for the next rate moves.",
    "anleihen": "Rising bond yields make borrowing more expensive for governments, companies and homebuyers and make stocks less attractive. Falling yields bring relief but can also signal worries about growth.",
    "zahlen": "Company results show early how demand and costs are developing. Good results allow investment and new jobs. If several companies in a sector disappoint, it points to a broader downturn.",
    "bank": "Banks supply companies and households with credit. When they do well, money flows more easily into investment. If they become more cautious or more tightly regulated, lending can slow.",
    "einzelfall": "For now mostly a single story. It only matters for the wider economy if orders, jobs or investment are affected on a larger scale.",
    "thema_rohstoffe": "Commodity prices and exchange rates help determine what production and imports cost. If these costs rise, profits come under pressure or prices go up. If they fall, companies and consumers get relief.",
}


def ausblick_en(titel, text, thema, weich=False):
    """Wie ausblick(), aber mit englischem Text."""
    name, satz = ausblick(titel, text, thema, weich)
    if satz is None:
        return None
    if name == "thema":
        return TEXTE_EN["einzelfall"] if satz == EINZELFALL else TEXTE_EN["thema_rohstoffe"]
    return TEXTE_EN.get(name)
