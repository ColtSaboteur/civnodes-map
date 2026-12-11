# CivNodes Map

An interactive map of the CivNodes world, with settlements, claims, photospheres, and player-provided overlays.

[**Open the map**](https://civ-nodes-map.com/) · [Updating map data](docs/updating.md) · [CivNodes](https://civnodes.com/)

![CivNodes claims reference map](site/images/claims.png)

## Explore

- Jump to X/Z coordinates and inspect the world map.
- View claim polygons by default, compare the reference image, and check the claims' last update date.
- Toggle settlements and 360° photospheres.
- Load node data from the included JSMacros scraper or a SnitchMod database as an overlay.

## Run locally

From this repository's root, clone the two data repositories and serve the site:

```sh
git clone https://github.com/ColtSaboteur/civnodes-map-tiles.git site/map-data
git clone https://github.com/ColtSaboteur/civnodes-map-panoramas.git site/panoramas
python3 -m http.server --directory site 8080
```

Open [localhost:8080](http://localhost:8080). The browser loads Leaflet, SQL.js, and the photosphere viewer from CDNs.

## Data and deployment

| Repository | Contents |
| --- | --- |
| [civnodes-map](https://github.com/ColtSaboteur/civnodes-map) | Website, settlements, claim polygons and reference image, and tile generator |
| [civnodes-map-tiles](https://github.com/ColtSaboteur/civnodes-map-tiles) | Map tiles and world bounds |
| [civnodes-map-panoramas](https://github.com/ColtSaboteur/civnodes-map-panoramas) | Photosphere images and locations |

The GitHub Pages workflow reads the data repositories' `main` branches during deployment. Terrain PNGs load directly from the public tiles repository, pinned to the same commit as the map bounds. This keeps the 87,000-file terrain set out of the Pages package. See the [update guide](docs/updating.md) for rendering tiles, editing data, and testing changes.
