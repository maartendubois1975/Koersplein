import unittest
from transfer_sources import compare, diagnostics, volume_state, review_candidates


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

    def test_volume_conflicts(self):
        for volume, trades, expected in [(0, 2, 'zero_with_trades'),
                                         (1, 0, 'positive_without_trades'),
                                         (0, 0, 'volume_zero'),
                                         (None, 3, 'volume_missing'),
                                         (False, 3, 'volume_invalid'),
                                         (3, True, 'trade_count_invalid')]:
            self.assertEqual(volume_state(dict(volume=volume,trades=trades)),expected)
        rows = [('EUR', 1, False, kind, i) for i, kind in
                enumerate(['candidate', 'snapshot', 'reference', 'prior'])]
        self.assertEqual(review_candidates(rows, {'volume_conflict'}),rows[2:])
        self.assertEqual(review_candidates(rows, set()),rows)

    def test_duplicate_evidence(self):
        key = ('TEST','TESTID')
        item = dict(instrument=self.row,bars=[dict(self.bar,volume=0,trades=4)])
        tags = diagnostics({key:self.row},{'p':dict(arr=[item,item])},[])
        self.assertEqual(tags[key],{'cache_close_equal','cache_close_zero_with_trades'})

    def test_no_promotion(self):
        key = ('TEST','TESTID')
        item = dict(instrument=self.row, bars=[self.bar], eodVerified=True)
        for volume, conflicts, expected in [(1, [], 'eod_hint_positive_volume'),
                                            (0, [], 'volume_zero'),
                                            (None, [], 'volume_missing'),
                                            (1, [self.date], 'conflict')]:
            self.bar['volume'] = volume
            item['conflictDates'] = conflicts
            result = diagnostics({key:self.row},{'p':dict(arr=[item])},[])
            self.assertEqual(result[key],{'cache_close_equal','cache_close_'+expected})


if __name__ == '__main__':
    unittest.main()
