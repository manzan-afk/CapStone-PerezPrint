import jsQR from "jsqr";

const MAX_DECODE_SIZE = 1600;
const QUIET_ZONE_RATIO = 0.08;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the image."));
    };
    image.src = url;
  });
}

// Finds the QR code in an image file and returns a new PNG file containing only the code
// (with a small white margin). Returns null when no QR code can be detected.
export async function cropImageToQr(file) {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_DECODE_SIZE / Math.max(image.naturalWidth, image.naturalHeight));

  const decodeCanvas = document.createElement("canvas");
  decodeCanvas.width = Math.round(image.naturalWidth * scale);
  decodeCanvas.height = Math.round(image.naturalHeight * scale);
  const decodeContext = decodeCanvas.getContext("2d", { willReadFrequently: true });
  decodeContext.drawImage(image, 0, 0, decodeCanvas.width, decodeCanvas.height);

  const imageData = decodeContext.getImageData(0, 0, decodeCanvas.width, decodeCanvas.height);
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth",
  });
  if (!result) return null;

  const { topLeftCorner, topRightCorner, bottomRightCorner, bottomLeftCorner } = result.location;
  const xs = [topLeftCorner.x, topRightCorner.x, bottomRightCorner.x, bottomLeftCorner.x];
  const ys = [topLeftCorner.y, topRightCorner.y, bottomRightCorner.y, bottomLeftCorner.y];
  const minX = Math.min(...xs) / scale;
  const maxX = Math.max(...xs) / scale;
  const minY = Math.min(...ys) / scale;
  const maxY = Math.max(...ys) / scale;

  const side = Math.max(maxX - minX, maxY - minY);
  const margin = side * QUIET_ZONE_RATIO;
  const cropSize = Math.round(side + margin * 2);
  const cropX = (minX + maxX) / 2 - cropSize / 2;
  const cropY = (minY + maxY) / 2 - cropSize / 2;

  const output = document.createElement("canvas");
  output.width = cropSize;
  output.height = cropSize;
  const outputContext = output.getContext("2d");
  outputContext.fillStyle = "#ffffff";
  outputContext.fillRect(0, 0, cropSize, cropSize);
  outputContext.drawImage(image, -cropX, -cropY);

  const blob = await new Promise((resolve) => output.toBlob(resolve, "image/png"));
  if (!blob) return null;

  const baseName = (file.name || "gcash-qr").replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}-qr.png`, { type: "image/png" });
}
