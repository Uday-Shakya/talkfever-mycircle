const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024;
const AVATAR_DIMENSION = 256;

/**
 * Reads an image file from the user's device, center-crops & scales it to 256x256,
 * and returns a compact base64 data URL suitable for profile avatars.
 */
export function readAndResizeAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      reject(new Error('Please choose a PNG, JPG, WebP, or GIF image.'));
      return;
    }

    if (file.size > MAX_RAW_FILE_BYTES) {
      reject(new Error('Image file must be 5 MB or smaller.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = AVATAR_DIMENSION;
        canvas.height = AVATAR_DIMENSION;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser image processing is unavailable.'));
          return;
        }

        // Center-crop square from source image
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;

        ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_DIMENSION, AVATAR_DIMENSION);

        let dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }

        resolve(dataUrl);
      };
      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}
