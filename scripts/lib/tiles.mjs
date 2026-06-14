// scripts/lib/tiles.mjs
import sharp from "sharp";

const UA = { "User-Agent": "Mozilla/5.0 (sc-datav asset pipeline)" };

// Tải 1 tile, retry 3 lần. Trả về Buffer PNG/JPEG.
export async function fetchTile(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    } catch (err) {
      if (attempt === retries) throw new Error(`fetchTile fail ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
}

// grid: Buffer[rows][cols], mỗi tile tileSize px. Ghép thành 1 ảnh lớn.
export async function stitchTiles(grid, tileSize = 256) {
  const rows = grid.length;
  const cols = grid[0].length;
  const width = cols * tileSize;
  const height = rows * tileSize;

  const composites = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // chuẩn hoá mọi tile về PNG để composite an toàn
      const png = await sharp(grid[r][c]).png().toBuffer();
      composites.push({ input: png, left: c * tileSize, top: r * tileSize });
    }
  }

  return sharp({
    create: { width, height, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .composite(composites)
    .png()
    .toBuffer();
}
