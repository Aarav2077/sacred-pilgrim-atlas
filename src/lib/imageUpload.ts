const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export const isImageUploadConfigured = Boolean(cloudName && uploadPreset);

export async function uploadTemplePhoto(file: File): Promise<string> {
  if (!cloudName || !uploadPreset) {
    throw new Error('Image upload storage is not configured. Please paste an image URL instead.');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Only JPG, PNG, or WebP images are allowed.');
  }

  const maxBytes = 4 * 1024 * 1024; // 4 MB
  if (file.size > maxBytes) {
    throw new Error('Please choose an image smaller than 4 MB.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await response.json();
  if (!response.ok || !data.secure_url) {
    throw new Error(data?.error?.message || 'Failed to upload temple photo.');
  }

  return data.secure_url as string;
}