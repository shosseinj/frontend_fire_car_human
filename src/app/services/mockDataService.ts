// src/app/services/mockDataService.ts
import { MOCK_CONFIG } from "../config/testMode";

class MockDataService {
  private frameInterval: NodeJS.Timeout | null = null;
  private statusInterval: NodeJS.Timeout | null = null;
  private fpsInterval: NodeJS.Timeout | null = null;
  private listeners: Map<string, Function[]> = new Map();

  private currentFps = MOCK_CONFIG.fps;
  private currentFrameCount = MOCK_CONFIG.frameCount;
  private currentConnectionStatus = MOCK_CONFIG.connectionStatuses[0];
  private currentStreamStatus = MOCK_CONFIG.streamStatuses[0];
  private currentError = "";
  private isPlaying = true;
  private lastFrameTime = 0;
  private frameCounter = 0;
  private animationFrame: number | null = null;
  private canvas: HTMLCanvasElement | null = null;

  constructor() {
    // Create a hidden canvas for video generation
    if (typeof document !== "undefined") {
      this.canvas = document.createElement("canvas");
      this.canvas.width = 640;
      this.canvas.height = 360;
      this.canvas.style.display = "none";
      document.body.appendChild(this.canvas);
    }
    this.startMockDataGeneration();
  }

  // Event emitter pattern
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(callback);
  }

  off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index !== -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(data));
    }
  }

  private generateVideoFrame() {
    if (!this.canvas || !this.isPlaying) return;

    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw gradient background (lighter for better visibility)
    const gradient = ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
    gradient.addColorStop(0, "#1e293b");
    gradient.addColorStop(0.5, "#0f172a");
    gradient.addColorStop(1, "#020617");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw subtle grid lines (less frequent)
    ctx.strokeStyle = "rgba(0, 212, 255, 0.15)";
    ctx.lineWidth = 0.5;

    // Draw fewer grid lines for better performance
    for (let i = 0; i < this.canvas.width; i += 80) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, this.canvas.height);
      ctx.strokeStyle = "rgba(0, 212, 255, 0.1)";
      ctx.stroke();
    }
    for (let i = 0; i < this.canvas.height; i += 80) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(this.canvas.width, i);
      ctx.stroke();
    }

    // Draw moving face detection boxes (smooth animation)
    const time = Date.now() / 1000;
    const faceCount = 2; // Fixed number of faces for consistency

    for (let i = 0; i < faceCount; i++) {
      // Smoothly move boxes using sine waves
      const offsetX = Math.sin(time * 0.5 + i * 2) * 50;
      const offsetY = Math.cos(time * 0.3 + i * 2) * 30;

      const baseX = 200 + i * 250;
      const baseY = 120 + i * 50;

      const x = baseX + offsetX;
      const y = baseY + offsetY;
      const width = 140;
      const height = 160;

      // Draw face box with glow effect
      ctx.shadowColor = i === 0 ? "#00ff88" : "#ffaa00";
      ctx.shadowBlur = 15;
      ctx.strokeStyle = i === 0 ? "#00ff88" : "#ffaa00";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, width, height);

      // Draw face features
      ctx.shadowBlur = 10;

      // Face outline
      ctx.beginPath();
      ctx.arc(x + width / 2, y + height / 2.5, 50, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? "rgba(0, 255, 136, 0.1)" : "rgba(255, 170, 0, 0.1)";
      ctx.fill();

      // Eyes
      ctx.fillStyle = "#ffffff";
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(x + width / 3, y + height / 3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + (width * 2) / 3, y + height / 3, 6, 0, Math.PI * 2);
      ctx.fill();

      // Pupils (follow mouse? just animate them)
      const pupilOffsetX = Math.sin(time * 2 + i) * 3;
      const pupilOffsetY = Math.cos(time * 2 + i) * 2;

      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(x + width / 3 + pupilOffsetX, y + height / 3 + pupilOffsetY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + (width * 2) / 3 + pupilOffsetX, y + height / 3 + pupilOffsetY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Confidence label
      ctx.shadowBlur = 8;
      ctx.font = "bold 14px Vazir";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.fillText(`${Math.floor(92 + i * 3)}%`, x, y - 15);

      // Person name
      ctx.font = "12px Vazir";
      ctx.fillStyle = i === 0 ? "#00ff88" : "#ffaa00";
      ctx.fillText(i === 0 ? "علی محمدی" : "مهمان", x + 20, y - 35);
    }

    // Draw timestamp (lighter, less frequent updates)
    ctx.shadowBlur = 4;
    ctx.font = "12px Vazir";
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    const now = new Date();
    const timeString = now.toLocaleTimeString("fa-IR");
    ctx.fillText(`⏱️ ${timeString}`, 20, 30);

    // Draw FPS counter
    ctx.fillStyle = "rgba(0, 212, 255, 0.8)";
    ctx.fillText(`📊 ${this.currentFps} FPS`, 20, 50);

    // Draw status
    ctx.fillStyle = this.isPlaying ? "rgba(0, 255, 136, 0.8)" : "rgba(255, 170, 0, 0.8)";
    ctx.fillText(this.isPlaying ? "⚡ استریم فعال" : "⏸️ متوقف", 20, 70);

    // Reset shadow
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";

    // Convert to blob and emit
    this.canvas.toBlob(
      (blob) => {
        if (blob && this.isPlaying) {
          const url = URL.createObjectURL(blob);
          this.emit("newFrame", { url });

          // Clean up old URLs
          setTimeout(() => URL.revokeObjectURL(url), 100);
        }
      },
      "image/jpeg",
      0.7,
    ); // Lower quality for better performance
  }

  private startMockDataGeneration() {
    // Use requestAnimationFrame for smooth animation
    const animate = () => {
      if (this.isPlaying) {
        const now = Date.now();

        // Throttle to target FPS (24fps = ~41.67ms per frame)
        if (now - this.lastFrameTime >= 1000 / this.currentFps) {
          this.generateVideoFrame();
          this.frameCounter++;
          this.currentFrameCount++;
          this.lastFrameTime = now;

          // Update stats every second
          if (this.frameCounter >= this.currentFps) {
            // Randomly vary FPS between 22-26 for realism
            this.currentFps = Math.floor(Math.random() * 5) + 22;
            this.frameCounter = 0;

            this.emit("statsUpdate", {
              fps: this.currentFps,
              frameCount: this.currentFrameCount,
            });
          }
        }

        this.animationFrame = requestAnimationFrame(animate);
      }
    };

    // Start animation
    this.animationFrame = requestAnimationFrame(animate);

    // Change connection status randomly every 15 seconds (less frequent)
    this.statusInterval = setInterval(() => {
      if (Math.random() < 0.3) {
        // 30% chance to change status
        const randomIndex = Math.floor(Math.random() * MOCK_CONFIG.connectionStatuses.length);
        this.currentConnectionStatus = MOCK_CONFIG.connectionStatuses[randomIndex];

        // Randomly add stream status
        const streamIndex = Math.floor(Math.random() * MOCK_CONFIG.streamStatuses.length);
        this.currentStreamStatus = MOCK_CONFIG.streamStatuses[streamIndex];

        // Randomly generate error (5% chance)
        if (Math.random() < 0.05) {
          const errorIndex = Math.floor(Math.random() * MOCK_CONFIG.errors.length);
          this.currentError = MOCK_CONFIG.errors[errorIndex];
        } else {
          this.currentError = "";
        }

        this.emit("statusChange", {
          connectionStatus: this.currentConnectionStatus,
          streamStatus: this.currentStreamStatus,
          error: this.currentError,
        });
      }
    }, 15000);
  }

  public startStream() {
    this.isPlaying = true;
    this.lastFrameTime = 0;
    this.currentConnectionStatus = "متصل - در حال استریم (تست)";
    this.currentStreamStatus = "در حال پردازش فریم‌ها";
    this.currentError = "";

    // Restart animation if needed
    if (!this.animationFrame) {
      this.startMockDataGeneration();
    }

    console.log("🎥 Mock stream started");

    this.emit("statusChange", {
      connectionStatus: this.currentConnectionStatus,
      streamStatus: this.currentStreamStatus,
      error: this.currentError,
    });
  }

  public stopStream() {
    this.isPlaying = false;
    this.currentConnectionStatus = "متوقف شده (تست)";
    this.currentStreamStatus = "متوقف";

    // Cancel animation frame
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    console.log("⏸️ Mock stream stopped");

    this.emit("statusChange", {
      connectionStatus: this.currentConnectionStatus,
      streamStatus: this.currentStreamStatus,
      error: this.currentError,
    });
  }

  public getStatus() {
    return {
      isConnected: this.isPlaying && !this.currentError,
      isLoading: this.currentConnectionStatus.includes("در حال اتصال"),
      error: this.currentError,
      fps: this.currentFps,
      frameCount: this.currentFrameCount,
      streamStatus: this.currentStreamStatus,
      connectionStatus: this.currentConnectionStatus,
    };
  }

  public cleanup() {
    if (this.statusInterval) clearInterval(this.statusInterval);
    if (this.fpsInterval) clearInterval(this.fpsInterval);
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

export const mockDataService = new MockDataService();
