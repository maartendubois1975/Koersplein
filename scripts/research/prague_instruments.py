"""Extract only bounded instrument metadata from official PSE detail pages."""
import hashlib
import json
import re
import sys
from html.parser import HTMLParser


class Fields(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}
        self.tag = None
        self.cells = []
        self.isins = []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.cells = []
        if tag == "td" or (tag == "div" and "js-detail-isin" in dict(attrs).get("class", "").split()):
            self.tag = tag
            self.parts = []

    def handle_data(self, data):
        if self.tag:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            value = " ".join("".join(self.parts).split())
            (self.cells if tag == "td" else self.isins).append(value)
            self.tag = None
        if tag == "tr" and self.cells and self.cells[0] in (
                "Market Segment", "Trading Currency", "Ticker Xetra®", "Type Of Security"):
            if len(self.cells) != 2 or self.cells[0] in self.values:
                raise ValueError("FIELD_SCOPE")
            self.values[self.cells[0]] = self.cells[1]


def extract(raw, share):
    page = Fields()
    page.feed(raw.decode("utf8"))
    page.close()
    fields = page.values
    if (page.isins != [share["isin"]] or fields.get("Market Segment") != share["segment"]
            or fields.get("Trading Currency") != share["currency"]
            or not re.fullmatch("[A-Z0-9.-]{1,12}", fields.get("Ticker Xetra®", ""))
            or not re.fullmatch("[A-Za-z ]{1,32}", fields.get("Type Of Security", ""))):
        raise ValueError("INSTRUMENT_SCOPE")
    return dict(isin=share["isin"], segment=share["segment"], currency=share["currency"],
                xetra=fields["Ticker Xetra®"], security=fields["Type Of Security"],
                source="https://www.pse.cz/en/detail/" + share["isin"],
                sha256=hashlib.sha256(raw).hexdigest())


if __name__ == "__main__":
    share, = [s for s in json.load(open("data/euronext-prague.json"))["shares"] if s["isin"] == sys.argv[1]]
    print(json.dumps(extract(sys.stdin.buffer.read(), share)))
