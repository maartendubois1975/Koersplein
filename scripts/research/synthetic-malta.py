"""Generate test input on stdout only. Requires xlwt."""
import datetime
import json
import sys
import xlwt

book = xlwt.Workbook()
sheet = book.add_sheet('Synthetic')
rows = [['Symbol code', 'Daily High', 'Daily  Low', 'Open Price', 'Close Price',
         'CHANGE  in cents', 'TWAP', 'DEALS', 'VOLUME', 'VALUE', 'MARKET CODE *', 'DATE']]
with open('data/euronext-malta.json') as source:
    shares = json.load(source)['shares']
for day in (17, 18):
    for share in shares:
        rows.append([share['symbol'], 3, 1, 2, 2, 0, 2, 1, 10, 20, 510,
                     datetime.datetime(2026, 12, day)])
rows.append(['510 - Regular Market'])
style = xlwt.easyxf(num_format_str='DD/MM/YYYY')
for i, row in enumerate(rows):
    for j, value in enumerate(row):
        sheet.write(i, j, value, style if i and j == 11 else xlwt.Style.default_style)
book.save(sys.stdout.buffer)
