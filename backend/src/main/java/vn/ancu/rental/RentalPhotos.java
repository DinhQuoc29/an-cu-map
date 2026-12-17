package vn.ancu.rental;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Set;

final class RentalPhotos {
    private RentalPhotos() {}

    // Inspect dimensions before decoding. Only store re-encoded pixels, without EXIF or filenames.
    static byte[] jpeg(MultipartFile file) {
        try (var stream = new MemoryCacheImageInputStream(file.getInputStream())) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw new IOException();
            var reader = readers.next();
            try {
                reader.setInput(stream, true, true);
                int w = reader.getWidth(0), h = reader.getHeight(0);
                if (!Set.of("JPEG", "PNG").contains(reader.getFormatName().toUpperCase(java.util.Locale.ROOT))
                        || w > 2048 || h > 2048) throw new IOException();
                var rgb = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
                var graphics = rgb.createGraphics();
                try {
                    graphics.drawImage(reader.read(0), 0, 0, java.awt.Color.WHITE, null);
                } finally {
                    graphics.dispose();
                }
                var out = new ByteArrayOutputStream();
                ImageIO.write(rgb, "jpeg", out);
                return out.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ảnh không hợp lệ. Hãy dùng JPEG hoặc PNG tối đa 2048 px.");
        }
    }
}
