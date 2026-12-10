import { supabase } from './supabase';
import { Config } from '../constants/config';

/** Envoie une image de carte (photo de fond…) dans le stockage public et renvoie son URL. */
export async function uploadCardImage(localUri: string, prefix = 'card-bg'): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error('not-authenticated'), { status: 401 });
  const ext = localUri.toLowerCase().includes('.png') ? 'png' : 'jpg';
  const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
  const path = `${session.user.id}/${prefix}-${Date.now()}.${ext}`;
  const formData = new FormData();
  formData.append('file', { uri: localUri, type: contentType, name: `photo.${ext}` } as any);
  const response = await fetch(`${Config.supabaseUrl}/storage/v1/object/contact-avatars/${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: Config.supabaseAnonKey,
      'x-upsert': 'true',
    },
    body: formData,
  });
  if (!response.ok) throw Object.assign(new Error('upload-failed'), { status: response.status });
  const { data: { publicUrl } } = supabase.storage.from('contact-avatars').getPublicUrl(path);
  return publicUrl;
}
