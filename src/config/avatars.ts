export interface AvatarPreset {
  id: string;
  label: string;
  dataUri: string;
}

function makeBadgeSvg(bg1: string, bg2: string, accent: string, glyphPath: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><defs><linearGradient id="g" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse"><stop stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#g)"/><circle cx="60" cy="60" r="52" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/><g stroke="${accent}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${glyphPath}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const RIDER_AVATAR_PRESETS: readonly AvatarPreset[] = [
  {
    id: "apex-helmet",
    label: "Apex Helmet",
    dataUri: makeBadgeSvg(
      "#1F1209",
      "#0B0D14",
      "#F97316",
      '<path d="M32 68c0-18 13-32 30-32 16 0 28 12 28 28v10c0 4-3 7-7 7H44l-12-8v-5Z"/><path d="M62 48h26v13H67l-8-7 3-6Z"/>'
    ),
  },
  {
    id: "himalayan-adv",
    label: "Himalayan ADV",
    dataUri: makeBadgeSvg(
      "#071F18",
      "#0B0E16",
      "#10B981",
      '<path d="M24 80l22-34 14 20 12-16 24 30H24Z"/><circle cx="82" cy="38" r="6"/>'
    ),
  },
  {
    id: "ghat-switchback",
    label: "Ghat Hairpins",
    dataUri: makeBadgeSvg(
      "#17132A",
      "#090B12",
      "#A78BFA",
      '<path d="M34 84c0-10 52-8 52-18s-44-8-44-18 36-10 36-18"/><circle cx="78" cy="30" r="4"/>'
    ),
  },
  {
    id: "coastal-cruiser",
    label: "Coastal Run",
    dataUri: makeBadgeSvg(
      "#081D2B",
      "#090C14",
      "#38BDF8",
      '<path d="M28 70c8-6 16-6 24 0s16 6 24 0 12-4 16 0"/><path d="M38 56a22 22 0 0 1 44 0"/>'
    ),
  },
  {
    id: "forest-trail",
    label: "Jungle Trail",
    dataUri: makeBadgeSvg(
      "#0F1F12",
      "#090C11",
      "#4ADE80",
      '<path d="M60 28l-20 26h13l-15 22h44L67 54h13L60 28Z"/><path d="M60 76v14"/>'
    ),
  },
  {
    id: "nitro-tourer",
    label: "Sprint Tourer",
    dataUri: makeBadgeSvg(
      "#261019",
      "#0B0D14",
      "#FB7185",
      '<circle cx="40" cy="72" r="11"/><circle cx="80" cy="72" r="11"/><path d="M40 72l14-22h16l10 22"/><path d="M48 50h-9"/><path d="M64 42h11l5 8"/>'
    ),
  },
] as const;

export const POPULAR_MOTORCYCLES: readonly string[] = [
  "Royal Enfield Himalayan 450",
  "KTM 390 Adventure",
  "Triumph Scrambler 400X",
  "Royal Enfield Interceptor 650",
  "Bajaj Dominar 400",
  "BMW G 310 GS",
];

/**
 * Center-crops and resizes a user-selected image file to a compact 160x160 JPEG/WebP
 * data URL (< 40 KB) so custom rider avatars save cleanly without external object storage.
 */
export async function resizeImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, or WebP).");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Image must be smaller than 8 MB.");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not decode image file."));
      element.src = bitmapUrl;
    });

    const targetSize = 160;
    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser canvas is unavailable.");
    }

    const minEdge = Math.min(img.width, img.height);
    const sx = (img.width - minEdge) / 2;
    const sy = (img.height - minEdge) / 2;

    ctx.drawImage(img, sx, sy, minEdge, minEdge, 0, 0, targetSize, targetSize);

    const webp = canvas.toDataURL("image/webp", 0.84);
    if (webp.startsWith("data:image/webp") && webp.length < 140_000) {
      return webp;
    }
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
