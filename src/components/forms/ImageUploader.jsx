import { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { compressImageToBase64 } from '../../utils/format';
import { imageApi } from '../../services/api/endpoints';

export function ImageUploader({
  label = 'Upload Image',
  category = 'products',
  value = '',
  onChange,
  aspectClass = 'h-36 w-36',
  helperText = 'JPG, PNG or WebP (auto-compressed)',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localPreview, setLocalPreview] = useState('');

  const displaySrc = localPreview || value;

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploading(true);
    setProgress(20);
    try {
      const compressed = await compressImageToBase64(file);
      setLocalPreview(compressed.base64_data);
      setProgress(55);

      const res = await imageApi.upload({
        category,
        file_name: compressed.file_name,
        mime_type: compressed.mime_type,
        base64_data: compressed.base64_data,
      });

      setProgress(100);
      const uploadedUrl = res?.data?.url || res?.data?.thumbnail_url || '';
      onChange?.(uploadedUrl);
      setLocalPreview('');
      toast.success('Image uploaded to Google Drive');
    } catch (err) {
      setLocalPreview('');
      toast.error(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 400);
    }
  };

  const handleRemove = async () => {
    const previousUrl = value;
    onChange?.('');
    setLocalPreview('');
    if (previousUrl && previousUrl.includes('drive.google.com')) {
      try {
        await imageApi.delete(previousUrl);
      } catch {
        // Non-blocking cleanup failure
      }
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-sand-900 dark:text-stone-200">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className={`relative overflow-hidden rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50 dark:border-[#3a332d] dark:bg-[#161310] flex items-center justify-center shrink-0 ${aspectClass}`}
        >
          {displaySrc ? (
            <img src={displaySrc} alt={label} className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center text-sand-700/60 dark:text-stone-500 p-2 text-center">
              <UploadCloud className="h-6 w-6 mb-1" />
              <span className="text-[11px] font-medium">No photo</span>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-white p-2">
              <Loader2 className="h-5 w-5 animate-spin mb-1" />
              <span className="text-[11px] font-semibold">{progress}%</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sand-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sand-700 disabled:opacity-60 transition dark:bg-brand-500 dark:hover:bg-brand-600"
            >
              <Camera className="h-3.5 w-3.5" />
              {value ? 'Replace Photo' : 'Choose / Camera'}
            </button>
            {value && (
              <button
                type="button"
                disabled={uploading}
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
          <p className="text-xs text-sand-700/70 dark:text-stone-400">{helperText}</p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
