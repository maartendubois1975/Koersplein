"""Offline XPRA PL reconciliation. No network, archive writes or price output."""
import csv
import hashlib
import io
import json
import re
import sys
import zipfile
from collections import Counter
from datetime import date, datetime, time
from decimal import Decimal
from zoneinfo import ZoneInfo


def require(ok):
    if not ok:
        raise ValueError("XPRA_INVALID_PACKAGE")


def source(day, now):
    require(now.tzinfo is not None and day.weekday() < 5)
    if now < datetime.combine(day, time(19, 15), ZoneInfo("Europe/Prague")):
        return None
    return f"https://ftp.pse.cz/results.ak/pl{day:%y%m%d}.zip"


def parse(data, kind, day, wanted, outside=None):
    result = {}
    for row in csv.reader(io.StringIO(data.decode("cp1250")), strict=True):
        require(len(row) == (11 if kind == "BO" else 19))
        isin = row[0]
        if isin not in wanted:
            if outside is not None:
                require(isin and row[3] == day.strftime("%Y/%m/%d"))
                outside[kind].append(isin)
            else:
                continue
        require(isin not in result and row[3] == day.strftime("%Y/%m/%d"))
        # Description_PL.pdf sections 1 and 4, zero-based open, close, low, high, volume.
        indices = (4, 5, 6, 7, 8) if kind == "BO" else (17, 4, 15, 16, 9)
        fields = [row[i].strip() for i in indices]
        for field in fields[:-1]:
            require(re.fullmatch(r"[0-9]{0,13}\.[0-9]{2}", field))
        require(re.fullmatch(r"[0-9]{1,11}", fields[-1]))
        if kind == "BO":
            require(row[10].strip().isascii() and row[10].strip().isdigit())
        result[isin] = (tuple(map(Decimal, fields)), row[2].strip(),
                        int(row[10]) if kind == "BO" else row[11])
    return result


def compare(bo, ak, day):
    if not bo or not ak:
        return "MISSING_ROW"
    if not bo[1] or bo[:2] != ak[:2]:
        return "CONFLICT"
    opening, closing, low, high, volume = bo[0]
    if not volume:
        return "ZERO_VOLUME_REVIEW"
    if not bo[2] or ak[2] != day.strftime("%Y/%m/%d"):
        return "TRADE_DATE_OR_COUNT_REVIEW"
    if not opening or not closing:
        return "MISSING_PRICE"
    if not low or not high or not low <= min(opening, closing) <= max(opening, closing) <= high:
        return "CONFLICT"
    return "MATCH_PENDING_ADMISSION"


def bic_status(bo, ak):
    if not bo or not ak:
        return "ROW_MISSING"
    if not bo[1] or not ak[1]:
        return "BIC_MISSING"
    if bo[1] != ak[1]:
        return "BIC_MISMATCH"
    return "BIC_PRESENT_BOTH"


def review(raw, day, now, shares, outside=None, extension=None):
    url = source(day, now)
    require(url and len(raw) <= 4000000)
    wanted = {s["isin"] for s in shares}
    require(len(wanted) == len(shares) and all(s["mic"] == "XPRA" and
            s["currency"] == "CZK" for s in shares))
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        names = {k: f"{k}{day:%y%m%d}.csv" for k in ("BO", "AK")}
        require(sorted(archive.namelist()) == sorted(names.values()))
        require(all(0 < i.file_size <= 8000000 for i in archive.infolist()))
        bo, ak = [parse(archive.read(v), k, day, wanted, outside) for k, v in names.items()]
    if outside is not None:
        outside["states"] = dict(Counter(compare(bo.get(k), ak.get(k), day)
                                         for k in (bo.keys() | ak.keys()) - wanted))
    if extension is not None:
        extension["checks"] = {}
        for segment, ids in extension["segments"].items():
            require(not wanted.intersection(ids))
            extension["checks"][segment] = dict(
                lines=len(ids),
                outcomes=dict(Counter(compare(bo.get(k), ak.get(k), day) for k in ids)),
                identity=dict(Counter(bic_status(bo.get(k), ak.get(k)) for k in ids)),
                missingBoth=len(set(ids) - bo.keys() - ak.keys()))
    rows = {key: compare(bo.get(key), ak.get(key), day) for key in sorted(wanted)}
    return dict(session=str(day), source=url, sha256=hashlib.sha256(raw).hexdigest(),
                counts=dict(Counter(rows.values())), listings=rows, storedPairs=0,
                modelInput=False, publicationApproved=False)


def verified_extension(raw):
    # Exact private metadata captured with the 13 PSE tables, never a rights grant.
    from pathlib import Path
    evidence = json.loads(Path("research/admission/2026-12-20/prague-universe.json").read_bytes())
    details = json.loads(raw)
    require(hashlib.sha256(json.dumps(details, sort_keys=True).encode()).hexdigest()
            == evidence["detailsSha256"])
    require(len(details) == evidence["detailCount"])
    segments = {}
    for item in details:
        fields = item["fields"]
        segment = fields["Market Segment"]
        require(segment in ("Free Market", "Start Market") and fields["Trading Currency"] == "CZK"
                and fields["Type Of Security"] == "Shares" and fields["Ticker Xetra®"])
        segments.setdefault(segment, []).append(item["isin"])
    return dict(segments=segments, evidence=evidence)


if __name__ == "__main__":
    try:
        with open("data/euronext-prague.json") as f:
            shares = json.load(f)["shares"]
        outside = {"BO": [], "AK": []} if sys.argv[2:3] == ["--coverage"] else None
        extension = None
        if outside is not None and len(sys.argv) == 4:
            with open(sys.argv[3], "rb") as handle:
                extension = verified_extension(handle.read(1000000))

        report = review(sys.stdin.buffer.read(4000001), date.fromisoformat(sys.argv[1]),
                        datetime.now().astimezone(), shares, outside, extension)
        if extension is not None:
            evidence = extension["evidence"]
            prior = evidence["sessions"].get(report["session"])
            if prior:
                require(prior["sha256"] == report["sha256"])
                require(prior["segmentChecks"] == {k: v["outcomes"] for k, v in extension["checks"].items()})
            report["extension"] = dict(snapshot=evidence["observedAt"], sha256=evidence["detailsSha256"],
                                       segments=extension["checks"], archiveWrite=False)
        if outside is not None:
            bo, ak = set(outside["BO"]), set(outside["AK"])
            report["outside"] = dict(boRows=len(outside["BO"]), akRows=len(outside["AK"]),
                                     both=len(bo & ak), distinct=len(bo | ak), checks=outside["states"])
        print(json.dumps(report, indent=2))
    except Exception:
        sys.exit("XPRA_INVALID_PACKAGE")
