"""Seed 300 clearly marked synthetic rentals. Run from the project root; see README."""
import argparse
import os
import random
from pathlib import Path

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_values

ROOT = Path(__file__).resolve().parents[2]
WARD_NAMES = [
    "Cầu Giấy", "Đống Đa", "Thanh Xuân", "Tây Hồ", "Hà Đông",
    "Long Biên", "Hoàng Mai", "Từ Liêm", "Ba Đình", "Hai Bà Trưng",
    "Hoàn Kiếm", "Nghĩa Đô", "Yên Hòa", "Phú Diễn", "Định Công",
]
# Colon is outside the registration/login alphabet. This is not a user account.
PUBLISHER = "demo:hanoi:rentals"
DEMO_OWNERS = [
    "Nguyễn Minh Anh", "Trần Quốc Bảo", "Lê Thu Hà", "Phạm Đức Long",
    "Hoàng Mai Linh", "Vũ Tuấn Kiệt", "Đỗ Ngọc Lan", "Bùi Quang Huy",
    "Đặng Thanh Thảo", "Ngô Việt Anh", "Dương Thị Hạnh", "Phan Thành Đạt",
    "Mai Khánh Linh", "Tạ Văn Nam", "Lý Thu Trang", "Cao Minh Khang",
    "Hồ Bảo Ngọc", "Trịnh Xuân Phúc", "Đinh Thanh Vân", "Lưu Quang Minh",
]
KINDS = {
    "ROOM": (16, 36, 100, 170, ["Phòng khép kín", "Phòng trọ", "Phòng có gác", "Phòng studio"]),
    "APARTMENT": (38, 105, 125, 205, ["Căn hộ", "Chung cư", "Căn hộ có bếp riêng"]),
    "HOUSE": (45, 125, 145, 235, ["Nhà nguyên căn", "Nhà riêng", "Nhà cho gia đình"]),
}
FEATURES = [
    ("có ban công", "Ban công nhỏ, có chỗ phơi đồ riêng."),
    ("đón nắng sáng", "Cửa sổ rộng, có rèm và điều hòa."),
    ("có sẵn nội thất", "Trang bị giường, tủ quần áo, bàn và bình nóng lạnh."),
    ("có góc làm việc", "Có bàn làm việc cạnh cửa sổ và kệ sách."),
    ("có máy giặt", "Có máy giặt và khu giặt phơi tách biệt."),
    ("có bếp và tủ lạnh", "Bếp điện, tủ lạnh và tủ bếp có sẵn."),
]


def places(cur, pbf, rng):
    import osmium

    factory = osmium.geom.GeoJSONFactory()
    wards = []
    for area in (osmium.FileProcessor(str(pbf)).with_locations().with_areas()
                 .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
                 .with_filter(osmium.filter.TagFilter(("boundary", "administrative")))):
        name = area.tags.get("name", "").removeprefix("Phường ")
        if name in WARD_NAMES and area.tags.get("admin_level") == "6":
            wards.append((name, factory.create_multipolygon(area)))

    roads = []
    for way in (osmium.FileProcessor(str(pbf)).with_locations()
                .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
                .with_filter(osmium.filter.KeyFilter("highway"))):
        name = way.tags.get("name", "")
        if not name.startswith(("Phố ", "Đường ", "Ngõ ", "Ngách ")) or len(name) > 65:
            continue
        if way.tags["highway"] not in ("residential", "tertiary", "living_street", "unclassified"):
            continue
        if way.tags.get("bridge") or way.tags.get("tunnel") or len(way.nodes) < 2:
            continue
        node = way.nodes[len(way.nodes) // 2]
        if node.location.valid() and 20.93 < node.lat < 21.11 and 105.72 < node.lon < 105.96:
            roads.append((name, round(node.lon, 6), round(node.lat, 6)))

    cur.execute("CREATE TEMP TABLE demo_roads (street text, point geometry(Point,4326)) ON COMMIT DROP")
    execute_values(cur, "INSERT INTO demo_roads VALUES %s", roads,
                   template="(%s,ST_SetSRID(ST_MakePoint(%s,%s),4326))", page_size=1000)
    cur.execute("CREATE INDEX ON demo_roads USING gist (point)")
    result = {}
    used = set()
    for ward, geometry in sorted(wards):
        cur.execute("""SELECT DISTINCT street, ST_Y(point), ST_X(point) FROM demo_roads
                       WHERE ST_Contains(ST_GeomFromGeoJSON(%s),point) ORDER BY 1,2,3""", (geometry,))
        candidates = cur.fetchall()
        rng.shuffle(candidates)
        selected = []
        for street, lat, lng in candidates:
            if street in used or any((lat-y)**2 + (lng-x)**2 < 0.001**2 for _, y, x in selected):
                continue
            selected.append((street, lat, lng))
            used.add(street)
            if len(selected) == 20:
                break
        if len(selected) != 20:
            raise ValueError(f"{ward}: chỉ có {len(selected)} điểm")
        result[ward] = selected
    if set(result) != set(WARD_NAMES):
        raise ValueError(f"Thiếu phường: {set(WARD_NAMES) - set(result)}")
    return result


def samples(cur, pbf):
    rng = random.Random(20261217)
    rows = []
    for ward, points in places(cur, pbf, rng).items():
        kinds = ["ROOM"] * 10 + ["APARTMENT"] * 6 + ["HOUSE"] * 4
        rng.shuffle(kinds)
        for (street, lat, lng), kind in zip(points, kinds):
            minimum, maximum, low, high, titles = KINDS[kind]
            area = rng.randint(minimum, maximum)
            rent = round(area * rng.randint(low, high) / 100) * 100000
            feature, detail = rng.choice(FEATURES)
            title = f"{rng.choice(titles)} {area} m² {feature} gần {street}"
            address = f"Khu vực {street}, phường {ward}, Hà Nội"
            description = (f"{detail} Đặt cọc {rng.choice([1, 2])} tháng. "
                           f"Phí dịch vụ {rng.choice([100, 150, 200, 250])}.000 đ/tháng.")
            rows.append((kind, title, address, lat, lng, rent, area, description))
    rng.shuffle(rows)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pbf", type=Path, default=ROOT / "infra/valhalla/data/hanoi.osm.pbf")
    parser.add_argument("--remove", action="store_true", help="Chỉ xóa bộ tin mẫu này")
    parser.add_argument("--dry-run", action="store_true", help="Kiểm tra rồi hoàn tác")
    args = parser.parse_args()
    load_dotenv(ROOT / "backend/.env")
    conn = psycopg2.connect(host=os.environ["DB_HOST"], port=os.environ["DB_PORT"],
                            dbname=os.environ["DB_NAME"], user=os.environ["DB_USER"],
                            password=os.environ["DB_PASSWORD"])
    try:
        with conn.cursor() as cur:
            if args.remove:
                cur.execute("""DELETE FROM rental_listing USING rental_account a
                               WHERE account_id=a.id AND a.username=%s AND demo_key LIKE 'hanoi-v1-%%'""",
                            (PUBLISHER,))
                print("Số tin mẫu đã chọn để xóa:", cur.rowcount)
                cur.execute("""DELETE FROM rental_account a WHERE username=%s AND
                               NOT EXISTS (SELECT FROM rental_listing WHERE account_id=a.id)""", (PUBLISHER,))
            else:
                rows = samples(cur, args.pbf)
                cur.execute("""INSERT INTO rental_account(username,password_hash,display_name,role)
                               VALUES (%s,'!','An Cư · Tin mẫu','MANAGER') ON CONFLICT DO NOTHING""", (PUBLISHER,))
                cur.execute("SELECT id FROM rental_account WHERE username=%s", (PUBLISHER,))
                owner = cur.fetchone()[0]
                execute_values(cur, """
                    INSERT INTO rental_listing (demo_key,account_id,kind,title,address,lat,lng,rent,area,description,phone,demo_owner_name)
                    VALUES %s ON CONFLICT (demo_key) DO NOTHING
                    """, [(f"hanoi-v1-{i:03d}", owner, *row,
                           f"000{random.Random(20270000 + i).randrange(10000000):07d}",
                           DEMO_OWNERS[random.Random(20280000 + i).randrange(len(DEMO_OWNERS))])
                          for i, row in enumerate(rows, 1)], page_size=300)
                print("Số tin mẫu mới:", cur.rowcount)
                cur.execute("""SELECT count(*),count(DISTINCT (lat,lng)),count(DISTINCT address)
                               FROM rental_listing WHERE account_id=%s AND demo_key LIKE 'hanoi-v1-%%'""", (owner,))
                if cur.fetchone() != (300, 300, 300):
                    raise ValueError("Cần đủ 300 địa chỉ và tọa độ riêng biệt")
        if args.dry_run:
            conn.rollback()
            print("Đã hoàn tác.")
        else:
            conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
