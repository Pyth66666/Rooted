// Browser-side preparation of a product-label photo for the scanner.
//
// Small ingredient print needs every pixel the camera captured, so the photo is
// only turned upright (EXIF orientation) and re-encoded; it is shrunk only when
// its long edge is over FULL_MAX. In tests on the scanner model, shrinking to
// 2048 px, splitting into zoomed close-ups and sharpening all read fewer
// ingredients than the plain full-resolution photo.

const FULL_MAX = 4096; // long edge cap; a 12 MP phone photo (4032 px) passes unchanged
const MAX_BYTES = 9.5 * 1024 * 1024; // stays under the route's 10 MB limit

export async function prepareLabelImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, FULL_MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.92, 0.85, 0.75]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    throw new Error("Photo too large after compression");
  } finally {
    bitmap.close();
  }
}
