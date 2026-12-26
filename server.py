#!/usr/bin/env python3
"""Finanzhero: lokaler Server. Holt News-Feeds und Kurse, baut daraus den Tagesüberblick.

Start: python3 server.py   (nur Python-Standardbibliothek nötig)
"""
import ipaddress, socket
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import math
import os
import re
import sys
import threading
import time
import urllib.parse
import urllib.request
import webbrowser
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from ausblick import ausblick, ausblick_en

BASE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(BASE, "web")
ARCHIVE = os.path.join(BASE, "data", "tage")
PORT = int(os.environ.get("PORT", "8765"))
REFRESH = 10 * 60  # Sekunden zwischen zwei Abrufen
UA = {"User-Agent": "Mozilla/5.0 (compatible; Finanzhero/1.0)", "Accept": "*/*"}

# (Name, Sprache, URL) - neue Quellen einfach hier ergänzen
FEEDS = [
    ("tagesschau", "de", "https://www.tagesschau.de/wirtschaft/index~rss2.xml"),
    ("Handelsblatt", "de", "https://www.handelsblatt.com/contentexport/feed/finanzen"),
    ("Handelsblatt", "de", "https://www.handelsblatt.com/contentexport/feed/wirtschaft"),
    ("FAZ", "de", "https://www.faz.net/rss/aktuell/finanzen/"),
    ("FAZ", "de", "https://www.faz.net/rss/aktuell/wirtschaft/"),
    ("Spiegel", "de", "https://www.spiegel.de/wirtschaft/index.rss"),
    ("n-tv", "de", "https://www.n-tv.de/wirtschaft/rss"),
    ("manager magazin", "de", "https://www.manager-magazin.de/finanzen/index.rss"),
    ("Der Standard", "de", "https://www.derstandard.at/rss/wirtschaft"),
    ("EZB", "en", "https://www.ecb.europa.eu/rss/press.html"),
    ("CNBC", "en", "https://www.cnbc.com/id/10000664/device/rss/rss.html"),
    ("CNBC", "en", "https://www.cnbc.com/id/100003114/device/rss/rss.html"),
    ("BBC", "en", "https://feeds.bbci.co.uk/news/business/rss.xml"),
    ("Guardian", "en", "https://www.theguardian.com/uk/business/rss"),
    ("MarketWatch", "en", "https://feeds.content.dowjones.io/public/rss/mw_topstories"),
]

# (Symbol, Name, Art, Nachkommastellen)
MARKETS = [
    ("^GDAXI", "Dax", "Punkte", 0),
    ("^STOXX50E", "Euro Stoxx 50", "Punkte", 0),
    ("^GSPC", "S&P 500", "Punkte", 0),
    ("^IXIC", "Nasdaq", "Punkte", 0),
    ("EURUSD=X", "Euro in Dollar", "$", 4),
    ("GC=F", "Gold je Unze", "$", 0),
    ("BZ=F", "Öl (Brent)", "$", 2),
    ("^TNX", "US-Rendite 10 J.", "%", 2),
    ("BTC-USD", "Bitcoin", "$", 0),
    ("^VIX", "VIX (Nervosität)", "Punkte", 1),
]

# Thema: (Gewicht, Suchmuster). Die Muster laufen über Titel + Anreißer, klein geschrieben.
TOPICS = {
    "Zinsen & Notenbanken": (5, r"\bezb\b|\becb\b|\bfed\b|federal reserve|notenbank|zentralbank|central bank|leitzins|zinsentscheid|zinssenk|zinserh|\bzins|interest rate|rate cut|rate hike|lagarde|geldpolitik|monetary policy|bundesbank|bank of england|bank of japan"),
    "Börse": (4, r"\bdax\b|b[öo]rse|aktien|kurssturz|kurssprung|wall street|stock|nasdaq|s&p 500|\bdow\b|\betf|shares|anleihe|\bbonds?\b|treasur|rallye|\bipo\b|börsengang|rendite"),
    "Konjunktur": (4, r"inflation|rezession|recession|\bbip\b|\bgdp\b|konjunktur|wirtschaftswachstum|arbeitsmarkt|arbeitslos|unemployment|payrolls|teuerung|verbraucherpreis|\bifo\b|tariff|\bzölle|\bzoll|bundeshaushalt|staatshaushalt|haushaltsdefizit|\bwachstum\b|schulden|export|economy"),
    "Rohstoffe & Währungen": (3, r"ölpreis|spritpreis|energiepreis|strompreis|\boil\b|\bgold|silber|silver|rohstoff|commodit|\bopec|gaspreis|\beuro\b.*dollar|dollar.*\beuro\b|wechselkurs|\byen\b|devisen|currency"),
    "Krypto": (2, r"bitcoin|krypto|\bcrypto\b|cryptocurr|ethereum|stablecoin|digitaler euro"),
    "Unternehmen": (2, r"konzern|quartal|earnings|übernahme|takeover|merger|acquir|acquisition|insolven|bankrupt|umsatz|revenue|gewinnwarnung|milliarden|billion|\brating|fusion|aktionär|stellenabbau|layoff|\bbank\b|\bbanken\b|sparkasse|paypal|bezahldienst"),
}
TOPICS = {k: (w, re.compile(p)) for k, (w, p) in TOPICS.items()}

# Ratgeber, Boulevard und Kolumnen sollen nicht in den Tagesüberblick
SOFT = re.compile(r"trinkgeld|weihnachtsgeschenk|\brezept|\breise|urlaub|podcast|kolumne|quiz|horoskop|geschenk|"
                  r"so sparen|tipps|gastbeitrag|newsletter|ratgeber|das sollten sie|sollten sie jetzt|"
                  r"how i |my wife|my husband|side hustle|make it")

# Verknüpfung zur Lernplattform: erste passende Regel gewinnt
LESSONS = [
    ("zinskurve", r"zinskurve|yield curve|zinsstruktur"),
    ("leitzins", r"leitzins|\bezb\b|\becb\b|\bfed\b|federal reserve|notenbank|zentralbank|zinsentscheid|zinssenk|zinserh|rate cut|rate hike|interest rate|monetary policy|lagarde"),
    ("inflation", r"inflation|teuerung|verbraucherpreis|kaufkraft|reallohn"),
    ("kreditrisiko", r"\brating|moody|\bfitch\b|bonität|kreditwürdig|zahlungsausfall"),
    ("anleihen", r"anleihe|\bbonds?\b|treasur|staatsschuld"),
    ("mna", r"übernahme|übernimmt|takeover|merger|acquir|acquisition|fusion|mehrheit an"),
    ("ausschuettung", r"dividend|aktienrückk|buyback"),
    ("unternehmenssteuer", r"körperschaftsteuer|unternehmenssteuer|gewerbesteuer|corporate tax"),
    ("kapitalertrag", r"abgeltungsteuer|kapitalertrag|\bkest\b|capital gains"),
    ("einkommensteuer", r"einkommensteuer|steuerreform|grundfreibetrag|income tax"),
    ("alternativen", r"private equity|hedgefonds|hedge fund|infrastrukturfonds"),
    ("optionen", r"\boption(en|s)\b|derivat|termingesch"),
    ("wechselkurse", r"wechselkurs|devisen|\byen\b|euro.*dollar|dollar.*euro|currency"),
    ("konjunktur", r"rezession|recession|konjunktur|\bbip\b|\bgdp\b|\bifo\b|arbeitsmarkt|arbeitslos|unemployment|wachstum\b|payrolls"),
    ("behavioral", r"\bblase\b|bubble|\bhype|panik|rallye|rally|euphorie"),
    ("abschluss", r"quartal|bilanz|earnings|umsatz|revenue|gewinnwarnung|insolven|bankrupt|cashflow|verlust"),
    ("konzern", r"beteiligung|tochterfirma|tochtergesellschaft"),
    ("kgv", r"börsengang|\bipo\b|bewertung|valuation|aktie|shares|stock"),
    ("diversifikation", r"\betf|depot|portfolio|geldanlage|altersvorsorge"),
]
LESSONS = [(k, re.compile(p)) for k, p in LESSONS]

STOP = set("""der die das den dem des ein eine einer eines einem einen und oder aber mit ohne für von vom zum zur im in am an
auf aus bei nach vor über unter um durch gegen wie was wer wo warum wieso ist sind war wird werden wurde hat haben kann können soll
sollen will sich nicht noch nur auch mehr als so dass es er sie wir ihr ihre seine jetzt neue neuer neuen neues diese dieser dieses
deutschland deutsche deutschen prozent euro milliarden millionen jahr jahre heute aktuell laut weiter weitere erste wieder usa trump verhängen setzen gibt schließt schließen plus minus
the a an and or but with without for of to in on at by from as is are was were be been will would can could has have had it its this that
these those what why how who new more than after before over into says said may year years percent billion million up down out not us""".split())

state = {"news": [], "markets": [], "updated": None, "errors": [], "loading": True}
lock = threading.Lock()
refresh_lock = threading.Lock()


def fetch(url, timeout=12):
    # Eigene Cookies je Abruf, weil manche Seiten sonst auf sich selbst umleiten
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor())
    with opener.open(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read(5_000_000)


def clean(s):
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def parse_date(s):
    try:
        d = email.utils.parsedate_to_datetime(s.strip())
    except Exception:
        try:
            d = dt.datetime.fromisoformat(s.strip().replace("Z", "+00:00"))
        except Exception:
            return None
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def classify(text):
    """Bestes Thema plus Relevanz. Jedes weitere getroffene Thema erhöht die Relevanz leicht."""
    hits = [(w, name) for name, (w, rx) in TOPICS.items() if rx.search(text)]
    if not hits:
        return "Sonstiges", 0
    hits.sort(reverse=True)
    return hits[0][1], hits[0][0] + 0.5 * (len(hits) - 1)


def load_feed(feed):
    source, lang, url = feed
    out = []
    for it in ET.fromstring(fetch(url)).iter("item"):
        get = lambda tag: it.findtext(tag) or ""
        title, link, text = clean(get("title")), get("link").strip(), clean(get("description"))
        when = parse_date(get("pubDate"))
        if not title or not when or not link.startswith(("https://", "http://")):
            continue
        low = (title + " " + text).lower()
        topic, score = classify(low)
        if source == "EZB":
            topic, score = "Zinsen & Notenbanken", 3
        soft = bool(SOFT.search(low))
        if soft:
            score -= 4
        lesson = next((k for k, rx in LESSONS if rx.search(low)), None)
        out.append({"title": title, "text": text if text != title else "", "url": link, "source": source,
                    "lang": lang, "time": int(when.timestamp()), "topic": topic, "score": score, "lesson": lesson,
                    "outlook": ausblick(title, text, topic, soft)[1], "outlook_en": ausblick_en(title, text, topic, soft)})
    return out


def load_market(m):
    symbol, name, unit, digits = m
    url = "https://query1.finance.yahoo.com/v8/finance/chart/%s?range=1mo&interval=1d" % urllib.parse.quote(symbol)
    res = json.loads(fetch(url))["chart"]["result"][0]
    pairs = [(t, c) for t, c in zip(res["timestamp"], res["indicators"]["quote"][0]["close"])
             if c is not None and math.isfinite(c)]
    meta = res["meta"]
    price = meta.get("regularMarketPrice") or pairs[-1][1]
    day = lambda t: dt.datetime.fromtimestamp(t + meta.get("gmtoffset", 0), dt.timezone.utc).date()
    last_time = meta.get("regularMarketTime") or pairs[-1][0]
    # Vortag = letzter Schlusskurs vor dem Tag des aktuellen Kurses
    before = [c for t, c in pairs if day(t) < day(last_time)]
    prev = before[-1] if before else None
    return {"name": name, "unit": unit, "digits": digits, "price": price, "prev": prev,
            "change": (price / prev - 1) * 100 if prev else None, "time": last_time,
            "series": [[t, c] for t, c in pairs if day(t) < day(last_time)] + [[last_time, price]]}


def tokens(item):
    return {w for w in re.findall(r"[a-zäöüß0-9]{3,}", item["title"].lower()) if w not in STOP}


def cluster(items):
    """Fasst Berichte verschiedener Medien zum selben Ereignis zusammen (Wortüberlappung der Titel)."""
    groups = []
    for it in items:
        tk = tokens(it)
        best, best_sim = None, 0
        for g in groups:
            common = len(tk & g["tokens"])
            sim = common / max(1, min(len(tk), len(g["tokens"])))
            if common >= 2 and sim >= 0.4 and sim > best_sim:
                best, best_sim = g, sim
        if best:
            best["items"].append(it)
        else:
            groups.append({"tokens": tk, "items": [it]})
    return groups


def build_top(news, now, lang="de"):
    if lang != "de":  # englische Ausgabe: nur englische Quellen, solange genug da sind
        own = [n for n in news if n["lang"] == lang]
        if sum(1 for n in own if now - n["time"] < 72 * 3600) >= 6:
            news = own
    recent = [n for n in news if now - n["time"] < 36 * 3600]
    if len(recent) < 10:
        recent = [n for n in news if now - n["time"] < 72 * 3600]
    ranked = []
    for g in cluster(sorted(recent, key=lambda n: -n["score"])):
        its = g["items"]
        sources = sorted({i["source"] for i in its})
        # Leitartikel: möglichst deutsch, relevant und mit Anreißer
        lead = max(its, key=lambda i: (i["lang"] == lang, bool(i["text"]), i["score"], i["time"]))
        age = (now - max(i["time"] for i in its)) / 3600
        score = max(i["score"] for i in its) + 2.5 * (len(sources) - 1) - age / 12 + (1 if lead["lang"] == lang else 0)
        ranked.append((score, lead, its, g["tokens"].union(*map(tokens, its))))
    ranked.sort(key=lambda r: -r[0])
    top, per_topic, used = [], {}, []
    for score, lead, its, words in ranked:
        if lead["topic"] == "Sonstiges" or per_topic.get(lead["topic"], 0) >= 2:
            continue
        if any(len(tokens(lead) & u) >= 2 for u in used):  # selbes Ereignis, anderer Blickwinkel
            continue
        used.append(words)
        per_topic[lead["topic"]] = per_topic.get(lead["topic"], 0) + 1
        more, seen = [], {lead["source"]}
        for i in its:
            if i["source"] not in seen:
                seen.add(i["source"])
                more.append({"source": i["source"], "url": i["url"]})
        top.append({**{k: lead[k] for k in ("title", "text", "url", "source", "time", "topic", "lesson", "lang", "outlook", "outlook_en")}, "more": more})
        if len(top) == 6:
            break
    return top


def save_day(day):
    os.makedirs(ARCHIVE, exist_ok=True)
    path = os.path.join(ARCHIVE, day["date"] + ".json")
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(day, f, ensure_ascii=False)
    os.replace(path + ".tmp", path)


def refresh():
    """Lädt alles parallel. Fällt eine Quelle aus, bleiben ihre letzten bekannten Daten stehen."""
    with refresh_lock:
        news, markets, errors = [], {}, []
        old = {m["name"]: m for m in state["markets"]}
        with concurrent.futures.ThreadPoolExecutor(12) as pool:
            feeds = {pool.submit(load_feed, f): f for f in FEEDS}
            quotes = {pool.submit(load_market, m): m for m in MARKETS}
            for fut, f in feeds.items():
                try:
                    news += fut.result()
                except Exception as e:
                    errors.append(f[0])
                    news += [n for n in state["news"] if n["source"] == f[0]]
                    print("Quelle nicht erreichbar:", f[2], e, file=sys.stderr)
            for fut, m in quotes.items():
                try:
                    markets[m[1]] = fut.result()
                except Exception as e:
                    errors.append("Kurs " + m[1])
                    if m[1] in old:
                        markets[m[1]] = old[m[1]]
                    print("Kurs nicht erreichbar:", m[0], e, file=sys.stderr)
        now = time.time()
        seen, unique = set(), []
        for n in sorted(news, key=lambda n: -n["time"]):
            key = n["title"].lower()
            if key in seen or n["url"] in seen or not -3600 < now - n["time"] < 7 * 86400:
                continue
            seen.update((key, n["url"]))
            unique.append(n)
        mk = [markets[m[1]] for m in MARKETS if m[1] in markets]
        with lock:
            state.update(news=unique, markets=mk, updated=int(now), errors=sorted(set(errors)), loading=False)
        if unique:
            save_day({"date": dt.date.today().isoformat(), "updated": int(now), "top": build_top(unique, now), "top_en": build_top(unique, now, "en"), "markets": mk})


def loop():
    while True:
        try:
            refresh()
        except Exception as e:
            print("Aktualisierung fehlgeschlagen:", e, file=sys.stderr)
            with lock:
                state["loading"] = False
        time.sleep(REFRESH)


def days():
    if not os.path.isdir(ARCHIVE):
        return []
    return sorted((f[:-5] for f in os.listdir(ARCHIVE) if re.fullmatch(r"\d{4}-\d\d-\d\d\.json", f)), reverse=True)


FILES = {"/": ("index.html", "text/html"), "/app.js": ("app.js", "text/javascript"),
         "/lektionen.js": ("lektionen.js", "text/javascript"), "/style.css": ("style.css", "text/css"),
         "/icon.png": ("icon.png", "image/png"), "/app.webmanifest": ("app.webmanifest", "application/manifest+json")}
for _n in ("icon-192", "icon-512", "icon-rand-512"):
    FILES["/%s.png" % _n] = (_n + ".png", "image/png")
for _n in ("lektionen-basics", "lektionen-asset", "lektionen-corporate", "lektionen-accounting", "ordner", "hilfen", "avatar", "gegenstaende", "monster", "dungeons", "szenen", "kampf", "film3d", "film", "spiel", "lesen", "fach-anleihen", "aufgaben", "training", "akademie"):
    FILES["/%s.js" % _n] = (_n + ".js", "text/javascript")
for _n in ("lektionen", "lektionen-basics", "lektionen-asset", "lektionen-corporate", "lektionen-accounting", "ordner"):
    FILES["/%s-en.js" % _n] = (_n + "-en.js", "text/javascript")
FILES["/ton.js"] = ("ton.js", "text/javascript")
for _n in ("hieb1", "hieb2", "hieb3", "schlag1", "schlag2", "schlag3", "schlag4", "klirr1", "klirr2", "klirr3", "wucht", "explosion", "blitz", "welle", "fluch", "flamme", "stern", "anstieg", "schnitt", "augen", "boss", "flug", "schlittern", "karte", "sieg", "niederlage", "muenzen", "stein", "musik-auftakt", "musik-kampf", "musik-boss", "musik-finale"):
    FILES["/ton/%s.m4a" % _n] = ("ton/%s.m4a" % _n, "audio/mp4")


class Handler(BaseHTTPRequestHandler):
    def send(self, body, ctype="application/json", code=200):
        self.send_response(code)
        self.send_header("Content-Type", ctype if ctype.startswith(("audio/", "image/")) else ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def json(self, obj, code=200):
        self.send(json.dumps(obj, ensure_ascii=False).encode(), code=code)

    def nur_heimnetz(self):
        # Im WLAN-Modus nur Geräte aus dem eigenen Netz bedienen, nie Adressen aus dem Internet
        try:
            ok = ipaddress.ip_address(self.client_address[0].removeprefix("::ffff:")).is_private
        except ValueError:
            ok = False
        if not ok:
            self.json({"error": "nur im Heimnetz"}, 403)
        return ok

    def do_GET(self):
        if not self.nur_heimnetz():
            return
        url = urllib.parse.urlparse(self.path)
        if url.path in FILES:
            name, ctype = FILES[url.path]
            with open(os.path.join(WEB, name), "rb") as f:
                return self.send(f.read(), ctype)
        if url.path == "/api/news":
            with lock:
                return self.json({k: state[k] for k in ("news", "updated", "errors", "loading")})
        if url.path == "/api/tag":
            available = days()
            wanted = urllib.parse.parse_qs(url.query).get("datum", [available[0] if available else ""])[0]
            if wanted not in available:
                return self.json({"days": available, "day": None, "loading": state["loading"]})
            with open(os.path.join(ARCHIVE, wanted + ".json"), encoding="utf-8") as f:
                return self.json({"days": available, "day": json.load(f), "loading": state["loading"]})
        self.json({"error": "nicht gefunden"}, 404)

    def do_POST(self):
        if not self.nur_heimnetz():
            return
        if self.path == "/api/aktualisieren":
            if time.time() - (state["updated"] or 0) > 30:  # Quellen nicht überlasten
                refresh()
            return self.json({"updated": state["updated"]})
        self.json({"error": "nicht gefunden"}, 404)

    def log_message(self, *a):
        pass


def wlan_adresse():
    # Adresse dieses Macs im Heimnetz (es wird nichts gesendet, nur die Route bestimmt)
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.168.0.1", 9))
            return s.getsockname()[0]
    except OSError:
        return None


WLAN = "--wlan" in sys.argv

if __name__ == "__main__":
    address = "http://localhost:%d" % PORT
    try:
        ThreadingHTTPServer.request_queue_size = 128  # Browser laden viele Dateien gleichzeitig
        server = ThreadingHTTPServer(("0.0.0.0" if WLAN else "127.0.0.1", PORT), Handler)
    except OSError:
        print("Finanzhero läuft schon oder der Port ist belegt:", address)
        if "--open" in sys.argv:
            webbrowser.open(address)
        sys.exit(0)
    threading.Thread(target=loop, daemon=True).start()
    print("Finanzhero läuft:", address, "(Beenden mit Ctrl+C)")
    if WLAN:
        print("Am Handy im selben WLAN öffnen: http://%s:%d" % (wlan_adresse() or "IP-DES-MACS", PORT))
        print("Nur im eigenen WLAN nutzen, nicht in öffentlichen Netzen.")
    if "--open" in sys.argv:
        webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
