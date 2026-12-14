"""Offline screening of exchange reports. No write path to the daily archive."""
import hashlib
import json
import math
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo


def day(value):
    match = re.fullmatch(r"/Date\((-?\d+)\)/", value or "")
    if match and int(match[1]) > 0:
        return datetime.fromtimestamp(int(match[1])/1000, ZoneInfo("Europe/Sarajevo")).date().isoformat()


def positive(n):
    return type(n) in (float, int) and math.isfinite(n) and n > 0


def valid_bar(o, h, low, c, volume):
    return (all(map(positive, (o, h, low, c, volume))) and int(volume) == volume
            and low <= min(o, c) <= max(o, c) <= h)


def classify(row, date):
    if day(row["TradingDay"]) != date:
        return "dateMismatch"
    v, t = row["Volume"], row["Trades"]
    if v == t == 0:
        return "zeroReported"
    if not positive(v):
        return "volumeUnknown"
    if not positive(t) or int(t) != t or day(row["LastTradeDate"]) != date:
        return "tradeMismatch"
    if valid_bar(*(row[k+"Price"] for k in ("Open", "Max", "Min", "Close")), v):
        return "ohlcv"
    return "invalidBar"


def isin(code):
    if not re.fullmatch(r"ME[A-Z0-9]{9}\d", code):
        return False
    digits = "".join(str(int(c, 36)) for c in code)
    return sum(sum(map(int, str(int(d)*(1+i%2)))) for i, d in enumerate(digits[::-1])) % 10 == 0


def eligible(name):
    return bool(name.strip()) and not re.search("ZIF|FOND|FUND|INVEST|ETF|UCITS|HOLDING", name.upper())


def build(root):
    import xlrd
    import openpyxl
    from io import BytesIO

    sources = {}

    def read(key, url, post=None):
        path = root/key
        data = path.read_bytes()
        sources[key] = dict(url=url, post=post, sha256=hashlib.sha256(data).hexdigest(),
                            fileTimeUTC=datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat())
        return data

    sase = "https://www.sase.ba/FeedServices/HandlerChart.ashx"
    register = json.loads(read("issuers", sase, "type=3&lng=1"))
    segments = {"Subsegment "+str(i): "Free market - Subsegment "+str(i) for i in range(1, 4)}
    segments["Official market - Companies"] = "The Official market - The Official market of companies"
    counts = Counter(r["Symbol"] for r in register)
    identities = {(r["Symbol"], r["SymbolDescription"], segments[r["Segment"]]) for r in register
                  if counts[r["Symbol"]] == 1 and r["SymbolType"] == "Shares"
                  and r["SymbolStatus"] == "Trading" and r["Segment"] in segments
                  and eligible(r["SymbolDescription"])}
    sessions = {}
    for path in sorted(root.glob("s2026-??-??")):
        date = path.name[1:]
        formatted = datetime.fromisoformat(date).strftime("%d.%m.%Y")
        rows = json.loads(read(path.name, sase, f"id=1&type=23&dateFrom={formatted}&start=1&lng=1"))
        symbols = Counter(r["Symbol"] for r in rows)
        result = Counter()
        for r in rows:
            symbol = r["Symbol"]
            if (symbol, r["SymbolDescription"], r["Segment"]) not in identities:
                result["outsideSelection"] += 1
            elif symbols[symbol] != 1:
                result["duplicate"] += 1
            else:
                result[classify(r, date)] += 1
        sessions[date] = dict(result) or {"emptyReport": 1}

    rankings = {}
    for path in sorted(root.glob("b2026-??-??")):
        date = path.name[1:]
        formatted = datetime.fromisoformat(date).strftime("%d-%m-%Y")
        data = read(path.name, "https://www.blberza.com/files/generated/mediareports/VecNovXLS/VN%20"+formatted+".xls")
        book = xlrd.open_workbook(file_contents=data)
        sheet = book.sheet_by_index(0)
        if xlrd.xldate_as_datetime(sheet.cell_value(4, 3), book.datemode).date().isoformat() != date:
            rankings[date] = {"dateMismatch": 1}
            continue
        prices = {}
        for start in (7, 15, 23):
            for i in range(start, start+5):
                symbol, name, price = sheet.row_values(i)[:3]
                if re.fullmatch("[A-Z0-9]+-R-A", str(symbol)) and eligible(name) and positive(price):
                    prices.setdefault(symbol, set()).add((name, price))
        rankings[date] = {"priceOnly": sum(len(v) == 1 for v in prices.values()),
                          "conflicts": sum(len(v) > 1 for v in prices.values())}

    base = "https://www.mnse.me/"
    links = re.findall(r'stockId=(\d+)">([^<]+)', read("f5", base).decode())
    profiles = {}
    for key, symbol in links:
        html = read("me"+key, base+"code/navigate.asp?Id=121&stockId="+key).decode()
        text = " ".join(re.sub("<[^>]+>", " ", html).split())
        code = re.search(r"ISIN (\w+)", text)
        name = re.search(r'<td class="waptitletd" colspan="2">([^<]+)', html)
        if (not code or not isin(code[1]) or not name or not eligible(name[1])
                or f"<h2>{symbol}</h2>" not in html or "Broj akcija" not in text
                or not re.search("Segment (Berzansko tržište - Prime classic|Slobodno tržište - Akcije) Tip", text)):
            profiles[key] = {"excluded": 1}
            continue
        dates = [datetime.strptime(d, "%d/%m/%y").date().isoformat()
                 for d, p in re.findall(r"(\d\d/\d\d/\d\d) (\d+\.\d+)", text) if positive(float(p))]
        profiles[key] = {"priceOnly": sorted(d for d, n in Counter(dates).items() if n == 1 and d <= "2026-12-11")}

    data = read("bg.xlsx", "https://bgdx.rs/data/2026/12/00147827.xlsx")
    sheet = openpyxl.load_workbook(BytesIO(data), read_only=True, data_only=True).active
    rows = [[x for x in r if x is not None] for r in sheet.iter_rows(max_row=116, values_only=True)]
    if rows[15][:2] != ["BELEX15 index", "14.12.2026"] or "14. decembar 2026." not in rows[13][0]:
        raise ValueError("Unexpected Belgrade session")
    traded = []
    for i, label in [(84, "Prime Listing Akcije"), (105, "Open Market Akcije")]:
        if rows[i] != [label] or rows[i+1][:3] != ["izdavalac", "simbol", "cena na zatvaranju"] or rows[i+1][8] != "obim trgovanja (kom)":
            raise ValueError("Unexpected share section")
        for r in rows[i+2:]:
            if not r:
                break
            if len(r) == 10 and eligible(r[0]) and re.fullmatch("[A-Z]+", r[1]):
                values = [str(r[j]) for j in (4, 5, 6, 2, 8)]
                if all(re.fullmatch(r"\d{1,3}(?:\.\d{3})*(?:,\d+)?", v) for v in values) and valid_bar(
                        *(float(v.replace(".", "").replace(",", ".")) for v in values)):
                    traded.append(r[1])
    return dict(mode="RESEARCH_ONLY", admitted=0, archived=0, confirmedNoTrade=0,
                rights="Commercial use, retention and transfer unverified. No issuer approved.",
                sources=sources, markets={
                    "XSSE": dict(screened=len(identities), sessions=sessions, next="Verify ISIN, issuer activity and session calendar. Zero is inconclusive."),
                    "XBLB": dict(sessions=rankings, next="Replace ranked samples with full share reports including volume and ISIN."),
                    "XMNX": dict(profiles=profiles, next="Verify issuer activity and obtain dated volume and session evidence."),
                    "XBEL": dict(date="2026-12-14", ohlcv=sum(n == 1 for n in Counter(traded).values()), next="Match ISIN and verify operating status and final session."),
                    "XMAE": dict(blocked=["https://www.mse.mk/en", "https://www.mse.org.mk/en"], next="Retry official register after HTTP 503.")})


if __name__ == "__main__":
    print(json.dumps(build(Path(sys.argv[1])), indent=2, sort_keys=True))
