// src/app/components/ui/LoadingSpinner.tsx
import React from "react";

type LoadingSpinnerProps = {
  size?: "small" | "medium" | "large";
  color?: string;
  className?: string;
};

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = "medium", color = "var(--accent)", className }) => {
  const sizes = {
    small: { width: 40, height: 40, borderWidth: 2 },
    medium: { width: 60, height: 60, borderWidth: 3 },
    large: { width: 80, height: 80, borderWidth: 4 },
  };

  const { width, height, borderWidth } = sizes[size];

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
      }}
    >
      <style>
        {`
          @keyframes cyberSpin {
            0% { 
              transform: rotate(0deg); 
              border-top-color: ${color}; 
              border-right-color: ${color === "var(--accent)" ? "var(--accent-2)" : color + "80"}; 
            }
            50% { 
              border-top-color: ${color === "var(--accent)" ? "var(--accent-2)" : color + "80"}; 
              border-right-color: ${color === "var(--accent)" ? "#0088ff" : color + "60"}; 
            }
            100% { 
              transform: rotate(360deg); 
              border-top-color: ${color}; 
              border-right-color: ${color === "var(--accent)" ? "var(--accent-2)" : color + "80"}; 
            }
          }
          @keyframes cyberSpinReverse {
            0% { 
              transform: rotate(0deg); 
              border-bottom-color: ${color === "var(--accent)" ? "#0088ff" : color + "60"}; 
              border-left-color: ${color}; 
            }
            50% { 
              border-bottom-color: ${color}; 
              border-left-color: ${color === "var(--accent)" ? "var(--accent-2)" : color + "80"}; 
            }
            100% { 
              transform: rotate(-360deg); 
              border-bottom-color: ${color === "var(--accent)" ? "#0088ff" : color + "60"}; 
              border-left-color: ${color}; 
            }
          }
        `}
      </style>

      <div
        style={{
          width: `${width}px`,
          height: `${height}px`,
          border: `${borderWidth}px solid transparent`,
          borderTop: `${borderWidth}px solid ${color}`,
          borderRight: `${borderWidth}px solid ${color === "var(--accent)" ? "var(--accent-2)" : color + "80"}`,
          borderRadius: "50%",
          animation: "cyberSpin 1.5s linear infinite",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: `${borderWidth * 2}px`,
            left: `${borderWidth * 2}px`,
            right: `${borderWidth * 2}px`,
            bottom: `${borderWidth * 2}px`,
            border: `${borderWidth}px solid transparent`,
            borderBottom: `${borderWidth}px solid ${color === "var(--accent)" ? "#0088ff" : color + "60"}`,
            borderLeft: `${borderWidth}px solid ${color}`,
            borderRadius: "50%",
            animation: "cyberSpinReverse 1s linear infinite",
          }}
        />
      </div>
    </div>
  );
};

export default LoadingSpinner;
