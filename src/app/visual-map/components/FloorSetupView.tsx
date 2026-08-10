type Props = {
  buildingName: string;
  floorCount: number;
  onFloorCountChange: (count: number) => void;
  onSubmit: () => void;
};

export default function FloorSetupView({
  buildingName,
  floorCount,
  onFloorCountChange,
  onSubmit,
}: Props) {
  return (
    <div className="floor-setup-screen">
      <div className="floor-setup-card">
        <div className="floor-setup-card__icon">🏢</div>
        <span>راه‌اندازی ساختمان</span>
        <h2>{buildingName} چند طبقه دارد؟</h2>
        <p>
          تعداد طبقات را مشخص کنید. هر طبقه بعداً فضای طراحی مستقل 2D و 3D خودش
          را خواهد داشت.
        </p>

        <div className="floor-count-control">
          <button
            type="button"
            onClick={() => onFloorCountChange(Math.max(1, floorCount - 1))}
          >
            −
          </button>
          <div>
            <strong>{floorCount.toLocaleString("fa-IR")}</strong>
            <span>طبقه</span>
          </div>
          <button
            type="button"
            onClick={() => onFloorCountChange(Math.min(20, floorCount + 1))}
          >
            +
          </button>
        </div>

        <div className="floor-setup-preview">
          <span>ساختار ساختمان</span>
          <div>
            {Array.from({ length: Math.min(floorCount, 6) }, (_, index) => (
              <i key={index} style={{ bottom: `${index * 7}px` }} />
            ))}
          </div>
          <small>
            همکف
            {floorCount > 1
              ? ` + ${(floorCount - 1).toLocaleString("fa-IR")} طبقه`
              : ""}
          </small>
        </div>

        <button type="button" className="floor-setup-submit" onClick={onSubmit}>
          ایجاد طبقات و ادامه
        </button>
      </div>
    </div>
  );
}
