export function claimsData(data) {
  const { source, claims, updatedAt } = data;
  const date = new Date(`${updatedAt}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updatedAt) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== updatedAt) {
    throw new Error("Claims need a valid YYYY-MM-DD update date.");
  }
  const extent = source?.worldBounds;
  if (!extent || ![extent.minX, extent.minZ, extent.maxX, extent.maxZ, source.width, source.height].every(Number.isFinite)
      || extent.minX >= extent.maxX || extent.minZ >= extent.maxZ || source.width <= 0 || source.height <= 0) {
    throw new Error("Claims need image dimensions and calibrated world bounds.");
  }
  if (!Array.isArray(claims) || !claims.length) throw new Error("No claim polygons were published.");
  const point = ([x, y]) => [
    extent.minZ + y / source.height * (extent.maxZ - extent.minZ),
    extent.minX + x / source.width * (extent.maxX - extent.minX)
  ];
  return {
    updatedAt,
    imageBounds: [[extent.minZ, extent.minX], [extent.maxZ, extent.maxX]],
    claims: claims.map(({ name, color, polygons }) => {
      if (typeof name !== "string" || !name.trim() || !/^#[0-9a-f]{6}$/i.test(color)
          || !Array.isArray(polygons) || !polygons.length) throw new Error("Each claim needs a name, color and polygons.");
      const parseRing = (ring) => {
        if (!Array.isArray(ring) || ring.length < 4 || ring.some((p) => !Array.isArray(p) || p.length !== 2
            || !p.every(Number.isFinite) || p[0] < 0 || p[0] > source.width || p[1] < 0 || p[1] > source.height)
            || ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1]) {
          throw new Error(`Invalid polygon for ${name}.`);
        }
        return ring.map(point);
      };
      return { name, color, polygons: polygons.map(({ outer, holes = [] }) => [parseRing(outer), ...holes.map(parseRing)]) };
    })
  };
}
