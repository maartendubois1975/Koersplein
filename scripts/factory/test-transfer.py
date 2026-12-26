import runpy, unittest
from pathlib import Path
api=runpy.run_path(str(Path(__file__).with_name('review-transfer.py')))

class Transfer(unittest.TestCase):
    def test_units(self):
        r=dict(symbol='A',currency='GBX')
        self.assertTrue(api['matches'](r,r))
        for value in ('GBP','',None):
            self.assertFalse(api['matches'](r,dict(r,currency=value)))
        self.assertFalse(api['matches'](r,dict(r,symbol='B')))
    def test_listings(self):
        self.assertNotEqual(*[api['key'](dict(mic=m,isin='NL0000000001')) for m in ['XLON','XAMS']])
    def test_volume(self):
        for v in (None,'',0,'0',-1,'NaN','Infinity'):
            self.assertFalse(api['positive'](v))
        self.assertTrue(api['positive']('1'))
    def test_private(self):
        with self.assertRaises(ValueError):
            api['review'](Path.cwd())
if __name__=='__main__': unittest.main()
