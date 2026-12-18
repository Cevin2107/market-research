import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalize} from '../src/domain.js';
import {sources} from '../src/views.js';

const read = profile => JSON.parse(readFileSync(new URL('../data/processed/'+profile+'/manifest.json', import.meta.url)));
const label = m => sources({spec:normalize(m),local:true});

for (const [profile,count] of [['sites1043',7],['sites1136',9]]) {
  test(profile+' remains defensively labeled from manifest',()=>{
    const release=read(profile);
    assert.equal(normalize(release).companies.linkedPoi,count);
    assert.ok(label(release).includes('Có '+count+' điểm đã tính ở lớp tiện ích.'));
    assert.ok(label(release).includes('Ba cửa hàng Điện máy XANH cùng một hệ thống.'));
  });
}
test('absent or out-of-range crosslinks are not presented as a count',()=>{
  const m=read('sites1136');
  for (const invalid of [undefined,null,'9',-1,1e4]) {
    m.revision.sites.linked_poi=invalid;
    assert.equal(normalize(m).companies.linkedPoi,undefined);
    assert.ok(!label(m).includes('đã tính ở lớp tiện ích'));
  }
});
