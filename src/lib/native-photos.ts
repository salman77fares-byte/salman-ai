import { Capacitor } from '@capacitor/core';

export type PhotoSource = 'camera' | 'gallery';
export type NativePhoto = { name: string; type: string; url: string; base64: string };

export function hasNativePhotoPicker(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Camera');
}

export function photoAttachment(dataUrl: string, format: string = 'jpeg'): NativePhoto {
  if (!/^data:image\/[\w.+-]+;base64,/.test(dataUrl)) throw new Error('تعذّر قراءة الصورة المختارة.');
  const type = dataUrl.slice(5, dataUrl.indexOf(';'));
  const extension = format.replace(/[^a-z0-9]/gi, '') || 'jpeg';
  return { name: `photo-${Date.now()}.${extension}`, type, url: dataUrl, base64: dataUrl };
}

export async function pickNativePhoto(source: PhotoSource): Promise<NativePhoto | null> {
  const { Camera, CameraSource, CameraResultType } = await import('@capacitor/camera');
  try {
    // Android Photo Picker grants access to the selected image only; no broad gallery permission.
    if (source === 'camera') {
      let permissions = await Camera.checkPermissions();
      if (permissions.camera !== 'granted') permissions = await Camera.requestPermissions({ permissions: ['camera'] });
      if (permissions.camera !== 'granted') throw new Error('اسمح بالوصول إلى الكاميرا من إعدادات التطبيق لالتقاط صورة.');
    }
    const photo = await Camera.getPhoto({
      source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      resultType: CameraResultType.DataUrl,
      quality: 85, width: 1600, height: 1600,
      correctOrientation: true, allowEditing: false, saveToGallery: false,
    });
    if (!photo.dataUrl) throw new Error('تعذّر قراءة الصورة المختارة.');
    return photoAttachment(photo.dataUrl, photo.format);
  } catch (error) {
    if (error instanceof Error && /cancel|canceled|cancelled|no image picked/i.test(error.message)) return null;
    throw error;
  }
}
