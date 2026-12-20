import unittest
from prague_universe import table, bind, group_rows


class Coverage(unittest.TestCase):
    def test_links(self):
        row = b'<tr><td><a href="/en/detail/CZ0000000000">Test</a></td></tr>'
        self.assertEqual(table(b'<table>'+row+b'</table>'), {'CZ0000000000'})
        for value in (row+row, b'<tr><td>missing</td></tr>', b''):
            with self.assertRaises(ValueError):
                table(b'<table>'+value+b'</table>')

    def test_binding(self):
        key = 'CZ0000000000'
        path = 'shares/free-market'
        item = dict(isin=key, path=path, sha256='a'*64, fields={
            'Market Segment': 'Free Market', 'Trading Currency': 'CZK',
            'Type Of Security': 'Shares', 'Ticker Xetra®': 'TEST'})
        index = {key: [path]}
        self.assertEqual(bind([item], index, [])[0]['xetra'], 'TEST')
        for field in item['fields']:
            with self.assertRaises(ValueError):
                bind([dict(item, fields={**item['fields'], field: ''})], index, [])
        with self.assertRaises(ValueError):
            bind([item, item], index, [])
        with self.assertRaises(ValueError):
            bind([item], index, [item])
        index[key].append('investment-funds/etfs')
        self.assertEqual(group_rows([key, 'other'], index), {'MULTIPLE': 1, 'UNRESOLVED': 1})
        with self.assertRaises(ValueError):
            bind([item], index, [])


if __name__ == '__main__':
    unittest.main()
