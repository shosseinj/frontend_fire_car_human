// src/app/components/video/VideoStats.tsx
import React from "react";

type VideoStatsProps = {
  isPlaying: boolean;
  fps: number;
  frameCount: number;
  connectionStatus: string;
};

const VideoStats: React.FC<VideoStatsProps> = ({ isPlaying, fps, frameCount, connectionStatus }) => {
  const stats = [
    {
      label: "FPS",
      value: fps,
      color: "var(--accent)",
    },
  ];

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
      {/* Live Badge - More compact */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "6px 14px",
          background: isPlaying ? "linear-gradient(90deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.1))" : "linear-gradient(90deg, rgba(107, 114, 128, 0.2), rgba(107, 114, 128, 0.1))",
          borderRadius: "16px",
          border: isPlaying ? "1px solid rgba(239, 68, 68, 0.3)" : "1px solid rgba(107, 114, 128, 0.3)",
          boxShadow: isPlaying ? "0 0 10px rgba(239, 68, 68, 0.2)" : "0 0 10px rgba(107, 114, 128, 0.2)",
        }}
      >
        <div
          style={{
            width: "8px",
            height: "8px",
            background: isPlaying ? "radial-gradient(circle, #ff0000, #ef4444)" : "radial-gradient(circle, #6b7280, #4b5563)",
            borderRadius: "50%",
            animation: isPlaying ? "pulse 1s infinite" : "none",
            filter: isPlaying ? "drop-shadow(0 0 6px #ff0000)" : "none",
          }}
        />
        <span
          style={{
            color: "#fff",
            fontWeight: "600",
            fontSize: "0.8rem",
          }}
        >
          {isPlaying ? "AI فعال" : "متوقف"}
        </span>
      </div>

      {/* Stats Grid - More compact */}
      <div style={{ display: "flex", gap: "20px" }}>
        {stats.map((stat, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              flexDirection: "column" as const,
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: "1rem",
                fontWeight: "700",
                color: stat.color,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {stat.value}
            </span>
            <span
              style={{
                fontSize: "var(--app-font-size-2xs)",
                color: "#94a3b8",
                textTransform: "uppercase" as const,
                letterSpacing: "0.5px",
              }}
            >
              {stat.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VideoStats;
