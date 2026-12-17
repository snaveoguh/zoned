import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
for (const kind of ['people', 'buildings'])
  test(kind + ' has 500 distinct square WebP studies', () => {
    const hashes = new Set();
    for (let id = 0; id < 500; id++) {
      const image = readFileSync(
        new URL(
          '../../../public/zoneone/assets/register/' +
            kind +
            '/' +
            id +
            '.webp',
          import.meta.url,
        ),
      );
      assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8X');
      assert.equal(image.readUIntLE(24, 3) + 1, 448);
      assert.equal(image.readUIntLE(27, 3) + 1, 448);
      hashes.add(createHash('sha256').update(image).digest('hex'));
    }
    assert.equal(hashes.size, 500);
  });
