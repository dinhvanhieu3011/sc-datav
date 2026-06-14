// Chụp ảnh render Demo0 bằng Chrome headless để verify bản đồ Hà Nội.
// Yêu cầu: dev server đang chạy (`pnpm dev`) + Google Chrome cài ở /Applications.
// Dùng: node scripts/verify-demo0.cjs [outPath]
const puppeteer = require("puppeteer-core");

const OUT = process.argv[2] || "/tmp/demo0-verify.png";
const URL = "http://localhost:5173/sc-datav/#/demo0";
const CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=metal", "--window-size=1600,900"],
    defaultViewport: { width: 1600, height: 900 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));

  await page.goto(URL, { waitUntil: "networkidle0", timeout: 60000 });
  // chờ camera GSAP (1.5s) + decode texture
  await new Promise((r) => setTimeout(r, 8000));
  await page.screenshot({ path: OUT });
  console.log("screenshot:", OUT);
  console.log("console errors:", errors.length ? errors : "none");
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
