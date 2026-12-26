"""Read local exchange files. Only emit identities and validation outcomes."""
import csv
import io
import json
import runpy
import sys
from pathlib import Path

classify = runpy.run_path(str(Path(__file__).with_name('central-europe.py')))['classify']


def warsaw(raw):
    import xlrd
    sheet = xlrd.open_workbook(file_contents=raw).sheet_by_index(0)
    if sheet.row_values(0)[:11] != ['Data', 'Nazwa', 'ISIN', 'Waluta', 'Kurs otwarcia',
            'Kurs max', 'Kurs min', 'Kurs zamknięcia', 'Zmiana', 'Wolumen', 'Liczba Transakcji']:
        raise ValueError('GPW_SCHEMA')
    for i in range(1, sheet.nrows):
        row = sheet.row_values(i)
        values = row[4:8]+row[9:11]
        if any(sheet.cell_type(i,j) not in (xlrd.XL_CELL_NUMBER,xlrd.XL_CELL_EMPTY)
               for j in (4,5,6,7,9,10)):
            raise ValueError('GPW_CELL_TYPE')
        yield [row[0], row[2], row[3], classify(values)]


def zurich(raw, wide=False):
    rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter=';', strict=True)
    rows.fieldnames = ['ISIN' if k == 'Isin' else k for k in rows.fieldnames]
    if len(set(rows.fieldnames)) != len(rows.fieldnames):
        raise ValueError('SIX_SCHEMA')
    required = {"Trade Date", "ISIN", "Trading Currency Code", "Six Product Segment Desc",
                "Opening Price Chf", "Daily High Price Chf", "Daily Low Price Chf",
                "Closing Price Chf", "Daily Volume", "Number Of Trades"}
    if wide and not required.issubset(rows.fieldnames):
        raise ValueError("SIX_SCHEMA")
    for row in rows:
        if wide and (None in row or None in row.values()):
            raise ValueError('SIX_WIDTH')
        if not wide and row['Six Product Segment Desc'] not in ('Blue Chip Shares','Mid & Small Cap Shares','Sparks Shares'):
            continue
        if not wide and row['Instrument Sub Type'] not in ('Registered Share','Bearer Share'):
            continue
        values = [row[k] for k in ('Opening Price Chf','Daily High Price Chf','Daily Low Price Chf',
                                    'Closing Price Chf','Daily Volume','Number Of Trades')]
        line = [row['Trade Date'],row['ISIN'],row['Trading Currency Code'],classify(values)]
        yield line + [row['Six Product Segment Desc'], row.get('Valor Number')] if wide else line


if __name__ == '__main__':
    decoder = {'XWAR':warsaw,'XSWX':zurich}[sys.argv[1]]
    if sys.argv[2:] == ['--wide'] and sys.argv[1] == 'XSWX':
        decoder = lambda data: zurich(data, wide=True)
    json.dump(list(decoder(sys.stdin.buffer.read())),sys.stdout)
