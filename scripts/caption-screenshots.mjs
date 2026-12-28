/**
 * Puts a caption above every Google Play screenshot.
 *
 *   node scripts/caption-screenshots.mjs [it-IT ...]
 *
 * Reads the raw captures in `store/raw/<locale>` and the captions in
 * `store/copy/<locale>.json`, and writes the images where fastlane takes them
 * from: `fastlane/metadata-android/<locale>/images/phoneScreenshots`. Without
 * arguments it runs on every locale that has captures. An output is never
 * edited by hand.
 *
 * Output is JPEG because Google Play refuses a PNG with an alpha channel, and
 * `rsvg-convert` always writes one. Requires `rsvg-convert` (`brew install
 * librsvg`) and `sips` (macOS). The font is Poppins, the brand's, and one
 * font for each script it lacks, all from `store/font` (SIL OFL): fontconfig
 * sees that folder alone, so the output does not depend on the fonts installed
 * on the machine. The Chinese font is cut to the GB 2312 characters.
 */

import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const raw = join(root, "store/raw");

/** The light theme's `primary` and `background`, and the dark theme's `accentBorder` (`src/theme`). */
const COLORS = { page: "#5B7553", title: "#FAF6EE", detail: "#EFD08A" };

/** Pixels cut from the top of a capture: Android's status bar, 24dp at 420 dpi. */
const STATUS_BAR = 63;

/** The font of the scripts Poppins lacks. */
const FONTS = {
  "ru-RU": "Montserrat",
  "ja-JP": "Zen Kaku Gothic New",
  "zh-CN": "Noto Sans SC Thin",
  "bn-BD": "Hind Siliguri",
  ar: "Cairo",
  ur: "Cairo",
};

const temporary = mkdtempSync(join(tmpdir(), "norbo-screenshots-"));
const fontConfig = join(temporary, "fonts.conf");
writeFileSync(
  fontConfig,
  `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><dir>${join(root, "store/font")}</dir><cachedir>${join(temporary, "cache")}</cachedir></fontconfig>
`,
);

/** @param {string} text */
const xml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/**
 * The page as SVG: brand background, the two-line caption centered on top, the
 * capture below it with rounded corners and no status bar. The caption band stays under a fifth
 * of the height: past that, Google leaves the screenshot out of its large
 * recommendation formats.
 *
 * @param {Buffer} png
 * @param {readonly string[]} caption
 * @param {string} font
 */
function page(png, [title, detail], font) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const size = Math.round(width * 0.062);
  const first = Math.round(height * 0.045) + size;
  const second = first + Math.round(size * 1.25);
  const top = second + Math.round(size * 0.85);
  const visible = height - STATUS_BAR;
  const scale = Math.min((height - top - height * 0.03) / visible, 0.88);
  const w = Math.round(width * scale);
  const x = Math.round((width - w) / 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><clipPath id="screen"><rect x="${x}" y="${top}" width="${w}" height="${Math.round(visible * scale)}" rx="${Math.round(w * 0.05)}"/></clipPath></defs>
<rect width="${width}" height="${height}" fill="${COLORS.page}"/>
<g font-family="${font}" text-anchor="middle">
<text x="${width / 2}" y="${first}" font-weight="700" font-size="${size}" fill="${COLORS.title}">${xml(title)}</text>
<text x="${width / 2}" y="${second}" font-weight="600" font-size="${Math.round(size * 0.86)}" fill="${COLORS.detail}">${xml(detail)}</text>
</g>
<image x="${x}" y="${top - Math.round(STATUS_BAR * scale)}" width="${w}" height="${Math.round(height * scale)}" preserveAspectRatio="none" clip-path="url(#screen)" href="data:image/png;base64,${png.toString("base64")}"/>
</svg>`;
}

const requested = process.argv.slice(2);
const locales = requested.length > 0 ? requested : readdirSync(raw).sort();

for (const locale of locales) {
  const { captions } = JSON.parse(
    readFileSync(join(root, "store/copy", `${locale}.json`), "utf8"),
  );
  const output = join(
    root,
    "fastlane/metadata-android",
    locale,
    "images/phoneScreenshots",
  );
  mkdirSync(output, { recursive: true });

  for (const name of readdirSync(join(raw, locale)).filter((file) => file.endsWith(".png")).sort()) {
    const screen = name.slice(0, -4).replace(/^\d\d-/, "");

    if (!captions[screen]) {
      throw new Error(`No caption "${screen}" in ${locale}.json`);
    }

    const svg = join(temporary, "page.svg");
    const png = join(temporary, "page.png");
    const target = join(output, name.replace(/\.png$/, ".jpg"));

    writeFileSync(svg, page(readFileSync(join(raw, locale, name)), captions[screen], FONTS[locale] ?? "Poppins"));
    execFileSync("rsvg-convert", ["--unlimited", svg, "-o", png], {
      // The fontconfig backend, not CoreText: only it reads FONTCONFIG_FILE.
      env: { ...process.env, FONTCONFIG_FILE: fontConfig, PANGOCAIRO_BACKEND: "fc" },
    });
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "95", png, "--out", target], {
      stdio: "ignore",
    });
    console.log(target.slice(root.length));
  }
}

rmSync(temporary, { recursive: true });
