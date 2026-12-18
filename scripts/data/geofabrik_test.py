"""Small offline checks only. Synthetic data below is not a parseable PBF."""
from hashlib import md5, sha256
from io import BytesIO
import importlib.util
import json
from types import SimpleNamespace
import unittest
from uuid import uuid4
from geofabrik import STAGE, ROOT, verify, alley, category, process, sha


class StageTests(unittest.TestCase):
    def test_hashes(self):
        data = b'OSMHeader synthetic checksum test'
        path = SimpleNamespace(name='test.pbf', open=lambda mode: BytesIO(data),
                               stat=lambda: SimpleNamespace(st_size=len(data)))
        digest = md5(data, usedforsecurity=False).hexdigest()
        def metadata(text):
            return SimpleNamespace(name='test.pbf.md5', stat=lambda: SimpleNamespace(st_size=len(text)),
                                   open=lambda mode: BytesIO(text.encode()),
                                   read_text=lambda enc: text)
        good = metadata(digest + '  test.pbf\n')
        self.assertEqual(verify(path, good)['sha256'], sha256(data).hexdigest())
        for text in ['0' * 32, '<html>error</html>', digest + ' other.pbf']:
            with self.assertRaises(ValueError):
                verify(path, metadata(text))
        with self.assertRaises(ValueError):
            verify(path, good, 'f' * 64)

    def test_alley(self):
        for name in ['Ngõ 1', 'Hẻm 23', 'Ngách 50/6', 'KIỆT 3']:
            self.assertTrue(alley({'name': name})['is_named_alley'])
        for name in [None, 'Ngô Quyền', 'Lý Thường Kiệt', 'Ngõa']:
            self.assertFalse(alley({'highway': 'service', 'name': name})['is_alley'])
        self.assertTrue(alley({'service': 'alley'})['is_tagged_alley'])

    def test_category(self):
        self.assertEqual(category({'amenity': 'cafe', 'tourism': 'hotel'}), 'cafe')
        self.assertIsNone(category({'building': 'school'}))

    @unittest.skipUnless(importlib.util.find_spec('osmium') and importlib.util.find_spec('shapely'),
                         'requires local osmium and shapely')
    def test_pilot_pbf(self):
        import osmium
        out = STAGE / ('test-pilot-' + uuid4().hex[:8])
        out.mkdir(parents=True)
        path = out / 'pilot.osm.pbf'
        with osmium.SimpleWriter(str(path)) as dst:
            for item in osmium.FileProcessor(str(ROOT / 'data/raw/osm-dong.osm')):
                dst.add(item)
        process(path, dict(filename_date='2026-12-18', source='osm-dong.osm test only'), out)
        doc = json.loads((out / 'manifest.json').read_bytes())
        self.assertEqual(len(doc['coverage']), 114)
        for layer, expected_ids in [('roads', 371), ('poi', 159)]:
            ids = set()
            for code, coverage in doc['coverage'].items():
                rows = []
                for shard in coverage[layer]['shards']:
                    file = out / shard['file']
                    self.assertEqual(sha(file), shard['sha256'])
                    rows.extend(json.loads(file.read_bytes())['features'])
                self.assertTrue(all(f['properties']['ward_code'] == code for f in rows))
                self.assertEqual(len(rows), coverage[layer]['count'])
                ids.update(f['id'] for f in rows)
            self.assertEqual(len(ids), expected_ids)


if __name__ == '__main__':
    unittest.main()
