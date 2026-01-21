'use server';

import { v2 as cloudinary } from 'cloudinary';

const ensureCloudinaryConfig = () => {
    if (
      !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
      !process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      throw new Error('Cloudinary environment variables are not set.');
    }

    cloudinary.config({
      cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
}

export async function getCloudinarySignature(folder: string) {
  ensureCloudinaryConfig();
  const timestamp = Math.round(new Date().getTime() / 1000);

  const signature = cloudinary.utils.api_sign_request(
    {
      timestamp: timestamp,
      folder: folder,
    },
    process.env.CLOUDINARY_API_SECRET!
  );

  return { timestamp, signature };
}

export async function deleteCloudinaryResource(publicId: string) {
  ensureCloudinaryConfig();
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error: any) {
    console.error('Error deleting cloudinary resource: ', error);
    throw new Error(`Failed to delete resource from Cloudinary. Reason: ${error.message || 'Unknown error'}`);
  }
}

export async function deleteResourcesByPrefix(prefix: string) {
    ensureCloudinaryConfig();
    try {
        const result = await cloudinary.api.delete_resources_by_prefix(prefix);
        console.log(`Cloudinary deletion result for prefix ${prefix}:`, result);
    } catch (error: any) {
        console.error(`Error deleting resources with prefix ${prefix}:`, error);
        throw new Error(`Failed to delete Cloudinary resources. Reason: ${error.message || 'Unknown error'}`);
    }
}
