ALTER TABLE rental_listing ADD COLUMN demo_owner_name VARCHAR(120);
ALTER TABLE rental_listing DROP CONSTRAINT rental_demo_no_contact;

UPDATE rental_listing
SET demo_owner_name = (ARRAY[
    'Nguyễn Minh Anh', 'Trần Quốc Bảo', 'Lê Thu Hà', 'Phạm Đức Long',
    'Hoàng Mai Linh', 'Vũ Tuấn Kiệt', 'Đỗ Ngọc Lan', 'Bùi Quang Huy',
    'Đặng Thanh Thảo', 'Ngô Việt Anh', 'Dương Thị Hạnh', 'Phan Thành Đạt',
    'Mai Khánh Linh', 'Tạ Văn Nam', 'Lý Thu Trang', 'Cao Minh Khang',
    'Hồ Bảo Ngọc', 'Trịnh Xuân Phúc', 'Đinh Thanh Vân', 'Lưu Quang Minh'
])[(abs(hashtext(demo_key)::bigint) % 20 + 1)::int],
    phone = '000' || lpad((abs(hashtext(demo_key || ':phone')::bigint) % 10000000)::text, 7, '0')
WHERE demo_key IS NOT NULL;

ALTER TABLE rental_listing ADD CONSTRAINT rental_demo_contact_fictional
    CHECK (
        (demo_key IS NULL AND demo_owner_name IS NULL)
        OR (demo_key IS NOT NULL AND demo_owner_name IS NOT NULL AND phone ~ '^000[0-9]{7}$')
    );
