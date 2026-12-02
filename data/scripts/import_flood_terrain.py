#!/usr/bin/env python3
"""Build Hanoi's relative elevation grid from the public Copernicus GLO-30 DSM tiles."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
import os
from pathlib import Path
import shutil
from urllib.request import urlopen

import numpy as np
import rasterio
from rasterio.merge import merge
from rasterio.windows import from_bounds

ROOT = Path(__file__).resolve().parents[2]
DEM_BUCKET = 'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com'
SOUTH, NORTH, WEST, EAST = 2085, 2140, 10528, 10605
TILES = [f'Copernicus_DSM_COG_10_N{lat}_00_E{lng:03d}_00_DEM'
         for lat in (20, 21) for lng in (105, 106)]


def download(cache_dir, name):
    path = cache_dir / f'{name}.tif'
    if path.exists():
        return path
    temporary = path.with_suffix('.part')
    try:
        with urlopen(f'{DEM_BUCKET}/{name}/{name}.tif', timeout=45) as response, temporary.open('wb') as output:
            shutil.copyfileobj(response, output)
            expected = response.headers.get('Content-Length')
        if expected and temporary.stat().st_size != int(expected):
            raise OSError(f'Incomplete elevation tile {name}')
        temporary.replace(path)
        return path
    finally:
        temporary.unlink(missing_ok=True)


def derive_cells(tiles):
    # Read native elevation samples, with a one-cell ring beyond the project boundary.
    bounds = (WEST / 100 - 0.012, SOUTH / 100 - 0.012, EAST / 100 + 0.012, NORTH / 100 + 0.012)
    with ExitStack() as stack:
        sources = [stack.enter_context(rasterio.open(path)) for path in tiles]
        crs = sources[0].crs
        if (crs is None or not crs.is_geographic or 'WGS 84' not in crs.to_wkt()
                or any(source.crs != crs for source in sources)):
            raise ValueError('Unexpected elevation raster coordinate reference system')
        surface, transform = merge(sources, bounds=bounds, dtype='float32', nodata=np.nan)
    elevation = surface[0]

    def slices(west, south, east, north):
        return from_bounds(west / 100, south / 100, east / 100, north / 100, transform=transform).round_offsets().round_lengths().toslices()

    rows = []
    for lat in range(SOUTH, NORTH):
        for lng in range(WEST, EAST):
            local_rows, local_cols = slices(lng, lat, lng + 1, lat + 1)
            outer_rows, outer_cols = slices(lng - 1, lat - 1, lng + 2, lat + 2)
            local = elevation[local_rows, local_cols]
            neighbors = elevation[outer_rows, outer_cols].copy()
            inner_start_row = local_rows.start - outer_rows.start
            inner_start_col = local_cols.start - outer_cols.start
            neighbors[inner_start_row:inner_start_row + local.shape[0],
                      inner_start_col:inner_start_col + local.shape[1]] = np.nan
            if not np.isfinite(local).all() or np.isfinite(neighbors).sum() < neighbors.size * 0.75:
                raise ValueError(f'Incomplete Copernicus DEM coverage in cell {lat}/{lng}')
            rows.append((lat, lng, round(float(np.median(local)), 2), round(float(np.nanmedian(neighbors)), 2)))
    return rows


def import_cells(rows):
    from dotenv import load_dotenv
    import psycopg2
    from psycopg2.extras import execute_values

    load_dotenv(ROOT / 'backend/.env')
    with psycopg2.connect(host=os.getenv('DB_HOST', 'localhost'), port=os.getenv('DB_PORT', '5432'),
                          dbname=os.environ['DB_NAME'], user=os.environ['DB_USER'], password=os.environ['DB_PASSWORD']) as connection:
        with connection.cursor() as cursor:
            execute_values(cursor, '''
                INSERT INTO flood_terrain_grid (lat_index, lng_index, local_median_m, surrounding_median_m)
                VALUES %s
                ON CONFLICT (lat_index, lng_index) DO UPDATE SET local_median_m = EXCLUDED.local_median_m,
                    surrounding_median_m = EXCLUDED.surrounding_median_m, imported_at = CURRENT_TIMESTAMP
                ''', rows, page_size=1000)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache-dir', type=Path, default=ROOT / 'data/terrain/cache')
    parser.add_argument('--apply', action='store_true', help='Write the validated grid to PostgreSQL')
    args = parser.parse_args()
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        tiles = list(pool.map(lambda name: download(args.cache_dir, name), TILES))
    rows = derive_cells(tiles)
    print(f'Computed {len(rows)} terrain cells from {len(tiles)} Copernicus GLO-30 tiles.')
    if args.apply:
        import_cells(rows)
        print(f'Loaded {len(rows)} cells into flood_terrain_grid.')
    else:
        print('Preview only. Pass --apply to store the validated terrain grid.')


if __name__ == '__main__':
    main()
