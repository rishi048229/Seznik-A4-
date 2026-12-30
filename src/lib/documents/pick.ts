import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { ensurePermission } from '@/lib/permissions';
import { fileToPreview } from '@/lib/documents/convert';
import type { PreviewPayload } from '@/lib/preview-session';

const DOCUMENT_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.ms-excel',
  'application/rtf',
  'text/rtf',
  'text/csv',
  'text/plain',
];

export async function pickDocument(): Promise<PreviewPayload | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: DOCUMENT_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  return fileToPreview({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType });
}

export async function pickPhoto(fromCamera: boolean): Promise<PreviewPayload | null> {
  if (fromCamera) {
    if (!(await ensurePermission('camera', 'to print a photo you just took'))) return null;
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    return {
      title: 'Camera photo',
      kind: 'image',
      uri: asset.uri,
      mimeType: asset.mimeType ?? 'image/jpeg',
    };
  }

  if (!(await ensurePermission('photos', 'to print a picture from your gallery'))) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.9,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  return {
    title: asset.fileName ?? 'Photo',
    kind: 'image',
    uri: asset.uri,
    mimeType: asset.mimeType ?? 'image/jpeg',
  };
}
