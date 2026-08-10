import VideoPlayer from "../../components/video/VideoPlayer";
import type { Camera } from "../types";

type Props = {
  camera: Camera;
  onClose: () => void;
};

export default function LiveCameraPreview({ camera, onClose }: Props) {
  return (
    <div className="live-preview-overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="live-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`نمایش زنده ${camera.camera_name}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="live-preview-header">
          <div className="live-preview-title">
            <span className="live-preview-title__icon" aria-hidden="true">
              ◉
            </span>
            <div>
              <span>LIVE CAMERA</span>
              <strong>{camera.camera_name}</strong>
            </div>
          </div>

          <div className="live-preview-actions">
            <span className="live-status">
              <i aria-hidden="true" />
              زنده
            </span>
            <button
              type="button"
              className="live-preview-close"
              onClick={onClose}
              aria-label="بستن نمایش زنده"
            >
              ×
            </button>
          </div>
        </header>

        <div className="live-preview-stage">
          <VideoPlayer cameraId={camera.source_id} title={camera.camera_name} />
        </div>

        <footer className="live-preview-footer">
          <div>
            <span>شناسه دوربین</span>
            <strong>#{camera.id}</strong>
          </div>
          <div>
            <span>منبع Runtime</span>
            <strong>{camera.source_id}</strong>
          </div>
          <span className="live-preview-note">
            این تصویر از همان پخش زنده مورد استفاده در صفحه جزئیات دوربین نمایش
            داده می‌شود.
          </span>
        </footer>
      </section>
    </div>
  );
}
