export function claimsData(data) {
  const { source, claims, updatedAt } = data;
  for (const value of [updatedAt, source?.updatedAt]) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new Error("Claims layers need valid YYYY-MM-DD update dates.");
    }
  }
  const extent = source?.worldBounds;
  if (!extent || ![extent.minX, extent.minZ, extent.maxX, extent.maxZ, source.width, source.height].every(Number.isFinite)
      || extent.minX >= extent.maxX || extent.minZ >= extent.maxZ || source.width <= 0 || source.height <= 0) {
    throw new Error("Claims need image dimensions and calibrated world bounds.");
  }
  if (!Array.isArray(claims) || !claims.length) throw new Error("No claim polygons were published.");
  const world = data.worldBounds;
  if (data.coordinateSystem !== "world-xz" || !world
      || ![world.minX, world.minZ, world.maxX, world.maxZ].every(Number.isFinite)
      || world.minX >= world.maxX || world.minZ >= world.maxZ) {
    throw new Error("Claims need world X/Z coordinates and valid world bounds.");
  }
  return {
    updatedAt,
    imageUpdatedAt: source.updatedAt,
    imageBounds: [[extent.minZ, extent.minX], [extent.maxZ, extent.maxX]],
    claims: claims.map(({ name, color, polygons }) => {
      if (typeof name !== "string" || !name.trim() || !/^#[0-9a-f]{6}$/i.test(color)
          || !Array.isArray(polygons) || !polygons.length) throw new Error("Each claim needs a name, color and polygons.");
      const parseRing = (ring) => {
        if (!Array.isArray(ring) || ring.length < 4 || ring.some((p) => !Array.isArray(p) || p.length !== 2
            || !p.every(Number.isFinite) || p[0] < world.minX || p[0] > world.maxX || p[1] < world.minZ || p[1] > world.maxZ)
            || ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1]) {
          throw new Error(`Invalid polygon for ${name}.`);
        }
        return ring.map(([x, z]) => [z, x]);
      };
      return { name, color, polygons: polygons.map(({ outer, holes = [] }) => [parseRing(outer), ...holes.map(parseRing)]) };
    })
  };
}
