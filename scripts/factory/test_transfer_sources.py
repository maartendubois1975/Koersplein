import unittest
from transfer_sources import compare, diagnostics


class Sources(unittest.TestCase):
    def setUp(self):
        self.date = '2026-12-21'
        self.row = dict(mic='TEST', symbol='A', isin='TESTID', currency='GBX',
                        complete=True, slot=5, open=3)
        self.bar = dict(date=self.date, close=5, volume=1)

    def test_identity(self):
        for key, expected in [('mic','listing_review'), ('isin','listing_review'),
                              ('symbol','symbol_review'), ('currency','unit_review')]:
            self.assertEqual(compare(self.row,self.date,self.bar,dict(self.row,**{key:'B'})),expected)
        self.assertEqual(compare(self.row,'2026-12-22',self.bar,self.row),'session_review')

    def test_direction(self):
        for n, expected in [('500','source_100x'),('0.05','register_100x'),
                            ('500.01','difference'),('5','equal'),('','missing_value')]:
            self.assertEqual(compare(self.row,self.date,dict(self.bar,close=n),self.row),expected)

    def test_no_promotion(self):
        key = ('TEST','TESTID')
        item = dict(instrument=self.row, bars=[self.bar], eodVerified=True)
        for volume, conflicts, expected in [(1, [], 'eod_hint_positive_volume'),
                                            (0, [], 'volume_review'),
                                            (None, [], 'volume_review'),
                                            (1, [self.date], 'conflict')]:
            self.bar['volume'] = volume
            item['conflictDates'] = conflicts
            result = diagnostics({key:self.row},{'p':dict(arr=[item])},[])
            self.assertEqual(result[key],{'cache_close_equal','cache_close_'+expected})


if __name__ == '__main__':
    unittest.main()
