# Updating map data

Run these commands from the website repository root, with the tiles repository
cloned at `site/map-data/`.

## Update map tiles

1. Install Python 3 if it is not already installed.
2. Install the dependencies once: `python3 -m pip install -r scripts/requirements.txt`.
3. Put the CivModern map data at `input/map.sqlite`.
4. Run `python3 scripts/generate_map.py`.

The script asks what to render:

- **Render whole map** replaces every tile from the database.
- **Select map areas** shows a preview. Drag over the 512 x 512 block map regions you want to update. Only the selected region pixels change.

Selected areas use the data in the database you provide, even when that data is older. Partial rendering only works when the database has the same world bounds as the existing tiles.

For a non-interactive full render, run:

```sh
python3 scripts/generate_map.py --mode whole
```

The generator writes `site/map-data/tiles/` and `site/map-data/api/config.json` together.
It only needs `input/map.sqlite`. PNG compression preserves every pixel; palette
encoding is used only when it reproduces the RGB pixels exactly.

Local previews read these tile files directly. During deployment, the workflow
checks out only the tiles repository's `api/` directory and adds a `tileUrl` to
the published configuration. Browsers fetch the original PNGs from GitHub's public
raw file host, pinned to that checkout's commit so bounds and terrain stay in sync.
The tiles are excluded from the Pages package to avoid syncing 87,000 image files
on every website deployment. Push tile updates before deploying the website.

To losslessly recompress an existing set without a database:

```sh
python3 scripts/generate_map.py --optimize-existing
```

`--output PATH` overrides the default `site/map-data/` output directory.

## Update claims

The claims have two independent layers: **Show claim polygons** is on by default;
**Show claims image** is off. Each displays its own last update date from
`site/api/claims.json`: `updatedAt` for polygons and `source.updatedAt` for the
image. These dates describe publication, not a claim's effective date.

1. Replace `site/images/claims.png` with the reference image and set
   `source.updatedAt` to the image update date in `YYYY-MM-DD` format.
2. Update the boundaries in `site/api/claims.json` and set `updatedAt` to the
   update date in `YYYY-MM-DD` format.
3. Set `source.width` and `source.height` to the image's pixel dimensions. The
   current image spans X/Z −15,000 to +15,000, inside the terrain tile bounds of
   −15,360 to +15,360. Keep `source.worldBounds` calibrated to the reference's
   coastlines; stretching the image to the tile bounds misaligns it.
4. Preview both layers, compare borders and coastlines at several zoom levels,
   then commit the image and its claim data together.

Each claim has a `name`, hex `color`, and `polygons`. Each polygon stores an
`outer` closed ring of **world `[X, Z]` coordinates**, and optional `holes` for
enclaves. Separate islands use separate polygons. The first and last vertex of
every ring must match. `coordinateSystem` is `world-xz`; the top-level
`worldBounds` limits valid coordinates. Claim positions are independent of the
reference image's size and calibration.

Use the reference image to guide ownership and inland divisions, then fit coastal
edges to the actual terrain tiles. The current coastal outlines use the zoom-3
terrain (15 world blocks per pixel), including small islands. Where tiles lack
terrain, the reference guides the boundary. Unlabeled territory is omitted and
abbreviated names are kept from the reference. Hover a polygon for its name, or
click/tap it for its update date.

With Node.js 22 or newer, check the claim geometry and coordinate conversion with:

```sh
node scripts/test-claims.mjs
```

## Update settlements

Edit `site/api/settlements.json` and commit it with the website. Settlements are loaded from the server and shown by default; players can hide them with the map toggle.

```json
{
  "settlements": [
    {
      "name": "Settlement name",
      "coordinates": { "x": 0, "z": 0 },
      "nation": "Nation name",
      "contact": "Player name",
      "visitors": "ask first",
      "discord": "https://discord.gg/example"
    }
  ]
}
```

`visitors` should be `welcome`, `not welcome`, or `ask first`. Discord links must use HTTPS.

## Update photospheres

The Photospheres layer reads `site/panoramas/panoramas.json` and its six-face PNG
images from [`civnodes-map-panoramas`](https://github.com/ColtSaboteur/civnodes-map-panoramas).
That repository's README describes how to register a new location. Publish its
`main` branch before deploying the map. Deployment checks out the latest data,
just like the map tiles, and includes it in the website size check.

For local preview, clone it once from the website repository root:

```sh
git clone https://github.com/ColtSaboteur/civnodes-map-panoramas.git site/panoramas
```

If it is already cloned, update it with `git -C site/panoramas pull --ff-only`.
For an existing sibling checkout, use `ln -s ../../civnodes-map-panoramas site/panoramas`
instead of cloning. This folder is ignored by the website repository.

Photospheres are off by default. Enable **Show photospheres** to see the cameras.
The camera at X −557, Z 466 opens the Anguish government building interior.
The viewer displays the upload date stored as `uploadedAt` (`YYYY-MM-DD`) in the
panoramas manifest. Older entries without a date show "Upload date unavailable".
Drag or swipe to look around, use the zoom controls, or focus the view and use
arrow keys. Close or Escape returns to the map. Pannellum 2.5.7 loads from its CDN
when a photosphere is opened; a failed viewer or image load leaves the map usable.

## Check locally

Run:

```sh
python3 scripts/generate_map.py --self-test
python3 -m http.server --directory site 8080
```

Open `http://localhost:8080`.
