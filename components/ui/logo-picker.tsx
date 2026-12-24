"use client";
import { useState } from "react";
import { ImageUp } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";

/** Any picture becomes a small PNG on the student's own device, so nothing big is ever sent and the file's hidden data stays behind. */
async function shrink(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    for (const size of [96, 64]) {
      const canvas = document.createElement("canvas"), pen = canvas.getContext("2d"), scale = size / Math.max(image.naturalWidth || size, image.naturalHeight || size);
      if (!pen) return null;
      canvas.width = canvas.height = size;
      const w = (image.naturalWidth || size) * scale, h = (image.naturalHeight || size) * scale;
      pen.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
      const png = canvas.toDataURL("image/png");
      if (png.length <= 40_000) return png;
    }
    return null;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
/** Sends one field, `logo`. Without a picture, a pattern made from the name stands in for it. */
export function LogoPicker({ of, initial = "", onChange }: { of: string; initial?: string; onChange?: (logo: string) => void }) {
  const [logo, setLogo] = useState(initial), [error, setError] = useState("");
  const set = (next: string) => { setLogo(next); onChange?.(next); };
  async function pick(file: File | undefined) {
    if (!file) return;
    const png = await shrink(file);
    if (png) set(png);
    setError(png ? "" : "We can't use this picture. Try a PNG or a JPG.");
  }
  return <div className="flex flex-wrap items-center gap-4">
    <input type="hidden" name="logo" value={logo} />
    <CompanyLogo name={of || "?"} logo={logo} />
    <div>
      <p className="font-medium">Logo <span className="font-normal text-muted-foreground">(optional)</span></p>
      <div className="mt-1 flex flex-wrap items-center gap-4">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
          <ImageUp size={17} aria-hidden="true" />{logo ? "Change it" : "Choose a picture"}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {logo && <button type="button" className="min-h-11 text-sm underline" onClick={() => set("")}>Remove</button>}
      </div>
      {error ? <p role="alert" className="mt-1 text-sm">{error}</p> : !logo && <p className="mt-1 text-sm text-muted-foreground">Without one, we draw this pattern from the name.</p>}
    </div>
  </div>;
}
