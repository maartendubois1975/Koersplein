"""Decode a local official report for the JS reviewer only (olefile and xlrd)."""
import datetime
import io
import json
import sys

import olefile
import xlrd

header = ['Symbol code', 'Daily High', 'Daily  Low', 'Open Price', 'Close Price',
          'CHANGE  in cents', 'TWAP', 'DEALS', 'VOLUME', 'VALUE', 'MARKET CODE *', 'DATE']
with olefile.OleFileIO(io.BytesIO(sys.stdin.buffer.read())) as doc:
    book = xlrd.open_workbook(file_contents=doc.openstream('Workbook').read())
sheet = book.sheet_by_index(0)
if book.nsheets != 1 or sheet.row_values(0) != header or '510 - Regular Market' not in sheet.cell_value(sheet.nrows-1, 0):
    raise ValueError('MSE_SCHEMA')
rows = []
for i in range(1, sheet.nrows-1):
    values = sheet.row_values(i)
    if not any(x != '' for x in values):
        continue
    if sheet.cell_type(i,11) != xlrd.XL_CELL_DATE or sheet.cell_type(i,0) != xlrd.XL_CELL_TEXT:
        raise ValueError('MSE_ROW')
    day = xlrd.xldate_as_datetime(values[11], book.datemode)
    if day.time() != datetime.time():
        raise ValueError('MSE_TIME')
    rows.append([day.date().isoformat(), values[0].strip(), values[10]] +
                [values[j] if sheet.cell_type(i,j)==xlrd.XL_CELL_NUMBER else None
                 for j in (3,1,2,4,7,8)])
json.dump(rows, sys.stdout, allow_nan=False)
