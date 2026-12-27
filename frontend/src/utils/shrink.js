// Makes a photo smaller in the browser before it is uploaded.
export async function shrink(file, maxWidth = 1200) {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, maxWidth / image.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const toBlob = (type) => new Promise((done) => canvas.toBlob(done, type, 0.82));
    let blob = await toBlob('image/webp');
    // Some browsers cannot make WebP and hand back a large PNG instead.
    if (blob?.type !== 'image/webp') blob = await toBlob('image/jpeg');
    return blob ?? file;
  } catch {
    return file; // The server says what is wrong with it.
  }
}
