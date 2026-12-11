import { Camera, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

function resizeImageToDataUrl(file, maxDimension = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height / width) * maxDimension);
            width = maxDimension;
          } else {
            width = Math.round((width / height) * maxDimension);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function OwnerPhotoField({ value, onChange, required = false, label = 'PC Owner Photo' }) {
  const inputRef = useRef(null);
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLocalError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setLocalError('Selected file is too large (max 8 MB).');
      return;
    }

    setProcessing(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setLocalError(err.message || 'Failed to process photo.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="form-group full">
      <label className="form-label">
        {label} {required && <span className="req">*</span>}
      </label>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: 14,
          borderRadius: 12,
          border: '1px dashed var(--border-strong)',
          background: 'var(--surface-muted)',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: '#ffffff',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {value ? (
            <img
              src={value}
              alt="PC Owner preview"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 8 }}>
              <Camera size={26} style={{ margin: '0 auto 4px', display: 'block' }} />
              <span style={{ fontSize: 11 }}>No Photo</span>
            </div>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>
            Upload a clear passport/ID-style photo of the PC owner
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 10 }}>
            Accepted formats: JPG, PNG, WebP. This photo will appear on the verification record and printable confirmation.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => inputRef.current?.click()}
              disabled={processing}
            >
              <Upload size={14} />
              {processing ? 'Processing...' : value ? 'Change Photo' : 'Upload Photo'}
            </button>
            {value && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onChange(null);
                  if (inputRef.current) inputRef.current.value = '';
                }}
              >
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
          {localError && <div className="form-error" style={{ marginTop: 6 }}>{localError}</div>}
        </div>
      </div>
    </div>
  );
}
