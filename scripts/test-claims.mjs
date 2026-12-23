import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { claimsData } from "../site/claims-data.js";

const fixture = () => ({
  updatedAt: "2026-12-10",
  coordinateSystem: "world-xz",
  worldBounds: { minX: -15360, minZ: -15360, maxX: 15360, maxZ: 15360 },
  source: { updatedAt: "2026-12-23", width: 1200, height: 1200, worldBounds: { minX: -15000, minZ: -15000, maxX: 15000, maxZ: 15000 } },
  claims: [{ name: "Test claim", color: "#123456", polygons: [{ outer: [[-15000, -15000], [15000, -15000], [0, 15000], [-15000, -15000]] }] }]
});

test("world X/Z coordinates use positive Z downward", () => {
  const data = claimsData(fixture());
  assert.equal(data.updatedAt, "2026-12-10");
  assert.equal(data.imageUpdatedAt, "2026-12-23");
  assert.deepEqual(data.imageBounds, [[-15000, -15000], [15000, 15000]]);
  assert.deepEqual(data.claims[0].polygons[0][0], [[-15000, -15000], [-15000, 15000], [15000, 0], [-15000, -15000]]);
});

test("changing the reference image calibration does not move claim polygons", () => {
  const original = fixture();
  const changed = fixture();
  changed.source.width = 2400;
  changed.source.worldBounds.minX = -14000;
  assert.deepEqual(claimsData(changed).claims, claimsData(original).claims);
  assert.notDeepEqual(claimsData(changed).imageBounds, claimsData(original).imageBounds);
});

test("keeps disconnected islands as separate polygons", () => {
  const data = fixture();
  data.claims[0].polygons.push({ outer: [[500, 500], [550, 500], [500, 550], [500, 500]] });
  assert.equal(claimsData(data).claims[0].polygons.length, 2);
});

test("preserves enclave holes inside the owning polygon", () => {
  const data = fixture();
  const hole = [[500, 500], [500, 550], [550, 500], [500, 500]];
  data.claims[0].polygons[0].holes = [hole];
  const polygon = claimsData(data).claims[0].polygons[0];
  assert.equal(polygon.length, 2);
  assert.deepEqual(polygon[1][0], [500, 500]);
});

test("rejects invalid dates, bounds, colors, open rings and off-world vertices", () => {
  for (const mutate of [
    (data) => { data.updatedAt = "2026-02-30"; },
    (data) => { data.source.updatedAt = "2026-02-30"; },
    (data) => { data.source.worldBounds.maxZ = -15000; },
    (data) => { data.claims[0].color = "red"; },
    (data) => { data.claims[0].polygons[0].outer.pop(); },
    (data) => { data.claims[0].polygons[0].outer[1][0] = 15361; }
  ]) {
    const data = fixture();
    mutate(data);
    assert.throws(() => claimsData(data));
  }
});

test("published claims are valid and match the reference image dimensions", async () => {
  const data = JSON.parse(await readFile(new URL("../site/api/claims.json", import.meta.url)));
  const image = await readFile(new URL("../site/images/claims.png", import.meta.url));
  assert.equal(data.source.width, image.readUInt32BE(16));
  assert.equal(data.source.height, image.readUInt32BE(20));
  const parsed = claimsData(data);
  assert.equal(new Set(parsed.claims.map(({ name }) => name)).size, parsed.claims.length);
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const claim of parsed.claims) {
    for (const polygon of claim.polygons) {
      for (const ring of polygon) {
        assert(new Set(ring.map(String)).size >= 3, `${claim.name}: degenerate ring`);
        for (let i = 0; i < ring.length - 1; i++) {
          for (let j = i + 2; j < ring.length - 1; j++) {
            const [a, b, c, d] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
            const crossing = cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
            assert(!crossing, `${claim.name}: crossing polygon edges ${i}, ${j}`);
          }
        }
      }
    }
  }
});
