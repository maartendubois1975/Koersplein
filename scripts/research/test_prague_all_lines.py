import io, zipfile, unittest
from datetime import datetime, date, timezone
from prague_all_lines import reconcile, GROUPS

class MarketTest(unittest.TestCase):
    def test_all_segments(self):
        day = date(2026,12,21)
        now = datetime(2026,12,22,tzinfo=timezone.utc)
        packet = io.BytesIO()
        ids = ['DE0007164600','NL0000009165','US0378331005','FR0000120271']
        pages = {name:f'<table><tr><td><a href="/detail/{i}">x</a></td></tr></table>'.encode()
                 for name,i in zip(GROUPS['shares'],ids)}
        with zipfile.ZipFile(packet,'w') as archive:
            archive.writestr('BO261221.csv',''.join(
                f'{i},Test,BIC,2026/12/21,1.00,2.00,1.00,2.00,1,2.00,1\n' for i in ids))
            archive.writestr('AK261221.csv',''.join(
                f'{i},Test,BIC,2026/12/21,2.00,0,0,0,0,1,2.00,2026/12/21,A,A,A,1.00,2.00,1.00,1\n' for i in ids))
        result = reconcile(pages,packet.getvalue(),day,now)
        self.assertEqual(result['total'],4)
        self.assertEqual(result['officialPairsArchived'],0)
        for segment in result['segments'].values():
            self.assertEqual(segment['checks'],{'MATCH_PENDING_ADMISSION':1})
        a,b,*_ = pages
        pages[a] = pages[b]
        with self.assertRaises(ValueError):
            reconcile(pages,packet.getvalue(),day,now)
