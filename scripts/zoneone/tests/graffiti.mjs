import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('graffiti uses transparent WebP within a combined 600 KiB',()=>{
  let bytes=0;
  for (const name of ['nora','rain','lies','warning']){
    const image=readFileSync(new URL('../../../public/zoneone/assets/graffiti/'+name+'.webp',import.meta.url));
    bytes+=image.length;
    assert.equal(image.toString('ascii',8,16),'WEBPVP8X');
    assert.ok(image[20]&16,'alpha channel');
    assert.equal(image.readUIntLE(24,3)+1,1536);
    assert.equal(image.readUIntLE(27,3)+1,768);
  }
  assert.ok(bytes<600*1024);
});
