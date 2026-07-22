// src/app/components/video/VideoControls.tsx
import React from "react";

type VideoControlsProps = {
  isPlaying: boolean;
  onTogglePlay: () => void;
  connectionStatus: string;
  onStartStream?: () => void;
  onStopStream?: () => void;
  onToggleFullscreen?: () => void; // New prop
  isFullscreen?: boolean; // New prop
};

const VideoControls: React.FC<VideoControlsProps> = ({ isPlaying, onTogglePlay, connectionStatus, onStartStream, onStopStream, onToggleFullscreen, isFullscreen = false }) => {
  const handleToggle = () => {
    if (onStartStream && onStopStream) {
      if (isPlaying) {
        onStopStream();
      } else {
        onStartStream();
      }
    }
    onTogglePlay();
  };

  const getButtonStyle = () => {
    const baseStyle: React.CSSProperties = {
      padding: "10px 20px",
      borderRadius: "10px",
      fontWeight: "600",
      fontSize: "0.9rem",
      border: "none",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      transition: "all 0.3s ease",
      color: "white",
    };

    if (isPlaying) {
      return {
        ...baseStyle,
        background: "linear-gradient(135deg, #dc2626, #991b1b)",
        boxShadow: "0 0 15px rgba(220, 38, 38, 0.4)",
      };
    } else {
      return {
        ...baseStyle,
        background: "linear-gradient(135deg, #16a34a, #15803d)",
        boxShadow: "0 0 15px rgba(22, 163, 74, 0.4)",
      };
    }
  };

  const getButtonText = () => {
    if (connectionStatus.includes("خطا")) {
      return "🔄 تلاش مجدد";
    }
    return isPlaying ? "⏸️ توقف استریم" : "▶️ شروع استریم";
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <button
        onClick={handleToggle}
        style={getButtonStyle()}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-1px)";
          if (isPlaying) {
            e.currentTarget.style.boxShadow = "0 0 20px rgba(220, 38, 38, 0.6)";
          } else {
            e.currentTarget.style.boxShadow = "0 0 20px rgba(22, 163, 74, 0.6)";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translateY(0)";
          if (isPlaying) {
            e.currentTarget.style.boxShadow = "0 0 15px rgba(220, 38, 38, 0.4)";
          } else {
            e.currentTarget.style.boxShadow = "0 0 15px rgba(22, 163, 74, 0.4)";
          }
        }}
      >
        {getButtonText()}
      </button>

      {/* Fullscreen Button */}
      <button
        onClick={onToggleFullscreen}
        style={{
          padding: "10px 20px",
          borderRadius: "10px",
          background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
          color: "white",
          border: "none",
          cursor: "pointer",
          fontSize: "0.9rem",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          transition: "all 0.2s ease",
          boxShadow: isFullscreen ? "0 0 20px rgba(139, 92, 246, 0.6)" : "none",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-1px)";
          e.currentTarget.style.boxShadow = "0 0 20px rgba(139, 92, 246, 0.6)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = isFullscreen ? "0 0 20px rgba(139, 92, 246, 0.6)" : "none";
        }}
        title={isFullscreen ? "خروج از تمام صفحه" : "تمام صفحه"}
      >
        {isFullscreen ? "⤓ خروج از تمام صفحه" : "⤢ تمام صفحه"}
      </button>

      {/* AI Button - Only when not playing */}
      {!isPlaying && (
        <button
          onClick={onStartStream}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            background: "linear-gradient(135deg, var(--accent), #1d4ed8)",
            color: "white",
            border: "none",
            cursor: "pointer",
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-1px)";
            e.currentTarget.style.boxShadow = "0 0 15px rgba(var(--accent-rgb), 0.6)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "none";
          }}
          title="شروع تشخیص چهره"
        >
          🤖 شروع AI
        </button>
      )}
    </div>
  );
};

export default VideoControls;
