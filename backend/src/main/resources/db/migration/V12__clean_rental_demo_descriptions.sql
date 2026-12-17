UPDATE rental_listing
SET description = trim(replace(
    description,
    'Dữ liệu giả lập để thử ứng dụng. Ghim chỉ minh họa khu vực.',
    ''
))
WHERE demo_key IS NOT NULL
  AND description LIKE '%Dữ liệu giả lập để thử ứng dụng. Ghim chỉ minh họa khu vực.%';
