import { Camera, X } from '~/components/icons/glyph';
import { useEffect, useRef, useState } from 'react';

/** Live camera (webcam or phone camera) for snapping a page. Calls onShot with a JPEG blob. */
export function CameraCapture({ onShot, onClose }: { onShot: (blob: Blob) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let alive = true;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } }, audio: false })
      .then((media) => {
        if (!alive) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          void video.current.play();
        }
      })
      .catch(() => setError('Could not open the camera. Allow camera access, or use “Photo or PDF” instead.'));
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function snap() {
    const element = video.current;
    if (!element || !element.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = element.videoWidth;
    canvas.height = element.videoHeight;
    canvas.getContext('2d')!.drawImage(element, 0, 0);
    canvas.toBlob((blob) => blob && onShot(blob), 'image/jpeg', 0.92);
  }

  return (
    <div className="ocr-camera" role="dialog" aria-modal="true" aria-label="Camera">
      <div className="ocr-camera-box">
        {error ? <div className="card group">{error}</div> : <video ref={video} playsInline muted />}
        <p className="caption" style={{ color: '#fff', textAlign: 'center' }}>
          Hold the page flat, fill the frame, and avoid shadows and glare.
        </p>
        <div className="ocr-actions">
          <button type="button" className="btn btn-primary" onClick={snap} disabled={Boolean(error)}>
            <Camera size={18} /> Take photo
          </button>
          <button type="button" className="btn btn-light" onClick={onClose}>
            <X size={18} /> Close
          </button>
        </div>
      </div>
    </div>
  );
}
