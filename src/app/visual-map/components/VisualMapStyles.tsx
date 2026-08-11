export default function VisualMapStyles() {
  return (
    <style jsx global>{`
          .visual-map-editor {
            --vm-bg: #eef2f7;
            --vm-surface: #ffffff;
            --vm-surface-2: #f8fafc;
            --vm-surface-3: #f1f5f9;
            --vm-border: #e2e8f0;
            --vm-border-strong: #cbd5e1;
            --vm-text: #0f172a;
            --vm-text-2: #475569;
            --vm-text-3: #94a3b8;
            --vm-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
            --vm-shadow-soft: 0 8px 24px rgba(15, 23, 42, 0.06);
            --vm-danger: #ef4444;
            --vm-camera: #ef4444;
            --vm-camera-soft: rgba(239, 68, 68, 0.1);
            --vm-section: var(--accent);
            --vm-section-soft: rgba(var(--accent-rgb), 0.1);

            width: 100%;
            height: calc(100dvh - 100px);
            min-height: 680px;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 0;
            overflow: hidden;
            box-sizing: border-box;
            background: var(--vm-bg);
            color: var(--vm-text);
          }


          .desktop-window {
            flex: 1;
            min-height: 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            border: 1px solid color-mix(in srgb, var(--vm-border) 82%, transparent);
            border-radius: 20px;
            background:
              linear-gradient(
                180deg,
                color-mix(in srgb, var(--vm-surface) 92%, rgba(var(--accent-rgb), 0.035)) 0%,
                var(--vm-surface) 100%
              );
            box-shadow:
              0 30px 80px rgba(15, 23, 42, 0.14),
              0 2px 8px rgba(15, 23, 42, 0.06);
          }

          .window-titlebar {
            min-height: 54px;
            padding: 0 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
            flex: 0 0 auto;
            border-bottom: 1px solid var(--vm-border);
            background:
              linear-gradient(
                135deg,
                color-mix(in srgb, var(--vm-surface) 88%, rgba(var(--accent-rgb), 0.08)),
                color-mix(in srgb, var(--vm-surface) 96%, transparent)
              );
            backdrop-filter: blur(24px) saturate(140%);
          }

          .window-brand,
          .window-title-status,
          .window-app-icon {
            display: flex;
            align-items: center;
          }

          .window-brand {
            min-width: 0;
            gap: 11px;
          }

          .window-app-icon {
            width: 30px;
            height: 30px;
            padding: 5px;
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            grid-template-rows: repeat(2, 1fr);
            gap: 2px;
            flex: 0 0 auto;
            box-sizing: border-box;
            border-radius: 8px;
            background: var(--accent);
            box-shadow: 0 5px 14px rgba(var(--accent-rgb), 0.25);
          }

          .window-app-icon span {
            display: block;
            border-radius: 1px;
            background: rgba(255, 255, 255, 0.96);
          }

          .window-title-copy {
            min-width: 0;
          }

          .window-title-copy strong,
          .window-title-copy span {
            display: block;
          }

          .window-title-copy strong {
            color: var(--vm-text);
            font-size: 0.78rem;
            font-weight: 750;
            letter-spacing: 0.01em;
          }

          .window-title-copy span {
            margin-top: 1px;
            color: var(--vm-text-3);
            font-size: 0.61rem;
          }

          .window-title-status {
            min-width: 0;
            gap: 10px;
            color: var(--vm-text-3);
            font-size: 0.63rem;
          }

          .sync-indicator {
            display: inline-flex;
            align-items: center;
            gap: 6px;
          }

          .sync-indicator i {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #22c55e;
            box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.1);
          }

          .window-separator {
            width: 1px;
            height: 18px;
            background: var(--vm-border);
          }

          .window-building-name {
            max-width: 220px;
            overflow: hidden;
            color: var(--vm-text-2);
            font-weight: 650;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .visual-map-editor[data-theme="dark"] {
            --vm-bg: #0f131a;
            --vm-surface: #171c24;
            --vm-surface-2: #1c222c;
            --vm-surface-3: #222a35;
            --vm-border: #2b3442;
            --vm-border-strong: #3b4656;
            --vm-text: #f8fafc;
            --vm-text-2: #cbd5e1;
            --vm-text-3: #7f8b9d;
            --vm-shadow: 0 20px 50px rgba(0, 0, 0, 0.32);
            --vm-shadow-soft: 0 10px 28px rgba(0, 0, 0, 0.22);
          }

          .editor-toolbar {
            min-height: 62px;
            padding: 9px 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
            flex: 0 0 auto;
            border-bottom: 1px solid var(--vm-border);
            background: color-mix(in srgb, var(--vm-surface) 96%, rgba(var(--accent-rgb), 0.02));
          }

          .toolbar-context,
          .toolbar-actions,
          .context-meta,
          .workspace-badges,
          .status-group {
            display: flex;
            align-items: center;
          }

          .toolbar-context {
            min-width: 0;
            gap: 12px;
          }

          .context-icon {
            position: relative;
            width: 38px;
            height: 38px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border: 1px solid rgba(var(--accent-rgb), 0.2);
            border-radius: 11px;
            background:
              radial-gradient(circle at 35% 30%, rgba(var(--accent-rgb), 0.18), transparent 55%),
              rgba(var(--accent-rgb), 0.08);
          }

          .context-icon__ring {
            width: 18px;
            height: 18px;
            border: 2px solid var(--accent);
            border-radius: 50%;
          }

          .context-icon__dot {
            position: absolute;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: var(--accent);
            box-shadow: 0 0 0 4px rgba(var(--accent-rgb), 0.1);
          }

          .command-path {
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }

          .command-path b {
            color: var(--vm-border-strong);
            font-weight: 400;
          }

          .context-copy {
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 2px;
          }

          .context-copy span,
          .workspace-kicker,
          .panel-heading span:not(.resource-total):not(.status-dot):not(.type-badge) {
            color: var(--vm-text-3);
            font-size: 0.7rem;
            font-weight: 600;
          }

          .context-copy strong {
            max-width: 320px;
            overflow: hidden;
            color: var(--vm-text);
            font-size: 0.95rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .context-meta {
            gap: 8px;
            margin-inline-start: 6px;
            color: var(--vm-text-2);
            font-size: 0.74rem;
          }

          .context-meta i {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: var(--vm-border-strong);
          }

          .toolbar-actions {
            gap: 8px;
            flex: 0 0 auto;
          }

          .command-group-label {
            margin-inline-end: 2px;
            color: var(--vm-text-3);
            font-size: 0.61rem;
            font-weight: 700;
          }

          .command-separator {
            width: 1px;
            height: 26px;
            margin: 0 2px;
            background: var(--vm-border);
          }

          .toolbar-btn {
            height: 40px;
            padding: 0 14px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.78rem;
            font-weight: 700;
            cursor: pointer;
            transition:
              transform 0.16s ease,
              background 0.16s ease,
              border-color 0.16s ease,
              opacity 0.16s ease;
          }

          .toolbar-btn:hover:not(:disabled) {
            transform: translateY(-1px);
            border-color: var(--vm-border-strong);
          }

          .toolbar-btn:disabled {
            opacity: 0.42;
            cursor: not-allowed;
          }

          .toolbar-btn--primary {
            border-color: transparent;
            background: var(--accent);
            color: #fff;
          }

          .toolbar-btn--danger {
            border-color: rgba(239, 68, 68, 0.2);
            background: rgba(239, 68, 68, 0.08);
            color: var(--vm-danger);
          }

          .editor-shell {
            flex: 1;
            min-height: 0;
            padding: 12px;
            display: grid;
            grid-template-columns: 286px minmax(0, 1fr) 270px;
            gap: 10px;
            background:
              linear-gradient(
                180deg,
                color-mix(in srgb, var(--vm-bg) 72%, var(--vm-surface) 28%),
                var(--vm-bg)
              );
          }

          .resource-panel,
          .inspector-panel,
          .workspace {
            min-height: 0;
            border: 1px solid color-mix(in srgb, var(--vm-border) 90%, transparent);
            border-radius: 14px;
            background:
              linear-gradient(
                180deg,
                color-mix(in srgb, var(--vm-surface) 96%, rgba(var(--accent-rgb), 0.02)),
                var(--vm-surface)
              );
            box-shadow:
              0 10px 30px rgba(15, 23, 42, 0.055),
              inset 0 1px 0 rgba(255, 255, 255, 0.03);
          }

          .resource-panel,
          .inspector-panel {
            padding: 14px;
          }

          .resource-panel {
            display: flex;
            flex-direction: column;
            gap: 14px;
            overflow: hidden;
          }

          .nav-pane-header {
            min-height: 44px;
            padding-bottom: 12px;
            display: flex;
            align-items: center;
            gap: 10px;
            border-bottom: 1px solid var(--vm-border);
          }

          .nav-pane-glyph {
            width: 32px;
            height: 32px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font-size: 0.9rem;
          }

          .nav-pane-header > div:last-child {
            min-width: 0;
          }

          .nav-pane-header span,
          .nav-pane-header strong {
            display: block;
          }

          .nav-pane-header span {
            color: var(--vm-text-3);
            font-size: 0.58rem;
          }

          .nav-pane-header strong {
            margin-top: 2px;
            color: var(--vm-text);
            font-size: 0.76rem;
          }

          .panel-section {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }

          .building-section {
            flex: 0 0 auto;
            padding-bottom: 14px;
            border-bottom: 1px solid var(--vm-border);
          }

          .resources-section {
            flex: 1;
            min-height: 0;
          }

          .panel-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
          }

          .panel-heading > div {
            min-width: 0;
          }

          .panel-heading h2 {
            margin: 2px 0 0;
            color: var(--vm-text);
            font-size: 0.9rem;
            line-height: 1.3;
          }

          .status-dot {
            width: 9px;
            height: 9px;
            border-radius: 50%;
            background: var(--vm-border-strong);
          }

          .status-dot.is-active {
            background: #22c55e;
            box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.12);
          }

          .building-address {
            margin: 0;
            color: var(--vm-text-3);
            font-size: 0.7rem;
            line-height: 1.65;
          }

          .resource-total {
            min-width: 28px;
            height: 24px;
            padding: 0 7px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font-size: 0.72rem;
            font-weight: 750;
          }

          .resource-tabs {
            padding: 4px;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 4px;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface-2);
          }

          .resource-tabs button {
            height: 34px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            border: 0;
            border-radius: 8px;
            background: transparent;
            color: var(--vm-text-3);
            font: inherit;
            font-size: 0.75rem;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
          }

          .resource-tabs button.is-active {
            background: var(--vm-surface);
            color: var(--vm-text);
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
          }

          .resource-search {
            height: 38px;
            padding: 0 10px;
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
            color: var(--vm-text-3);
          }

          .resource-search:focus-within {
            border-color: rgba(var(--accent-rgb), 0.45);
            box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.08);
          }

          .resource-search input {
            width: 100%;
            min-width: 0;
            border: 0;
            outline: 0;
            background: transparent;
            color: var(--vm-text);
            font: inherit;
            font-size: 0.75rem;
          }

          .resource-search input::placeholder {
            color: var(--vm-text-3);
          }

          .resource-list {
            flex: 1;
            min-height: 0;
            padding-inline-end: 2px;
            display: flex;
            flex-direction: column;
            gap: 7px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .resource-card {
            min-height: 58px;
            padding: 8px;
            display: grid;
            grid-template-columns: 36px minmax(0, 1fr) 30px;
            align-items: center;
            gap: 9px;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface-2);
            transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
          }

          .resource-card:hover {
            transform: translateY(-1px);
            border-color: var(--vm-border-strong);
            background: var(--vm-surface-3);
          }

          .resource-card.is-on-map {
            border-color: rgba(var(--accent-rgb), 0.2);
            background:
              linear-gradient(
                90deg,
                rgba(var(--accent-rgb), 0.045),
                var(--vm-surface-2) 42%
              );
          }

          .resource-card__icon {
            width: 36px;
            height: 36px;
            display: grid;
            place-items: center;
            border-radius: 10px;
            font-size: 0.95rem;
            font-weight: 800;
          }

          .resource-card__icon--section {
            background: var(--vm-section-soft);
            color: var(--vm-section);
          }

          .resource-card__icon--camera {
            background: var(--vm-camera-soft);
            color: var(--vm-camera);
          }

          .resource-card__copy {
            min-width: 0;
          }

          .resource-card__copy strong {
            display: block;
            overflow: hidden;
            color: var(--vm-text);
            font-size: 0.76rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .resource-card__copy span {
            display: block;
            margin-top: 3px;
            overflow: hidden;
            color: var(--vm-text-3);
            font-size: 0.64rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .resource-add {
            width: 32px;
            height: 32px;
            min-width: 32px;
            min-height: 32px;
            padding: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            justify-self: center;
            align-self: center;
            border: 1px solid rgba(var(--accent-rgb), 0.2);
            border-radius: 9px;
            background: rgba(var(--accent-rgb), 0.09);
            color: var(--accent);
            font: inherit;
            font-size: 0;
            font-weight: 800;
            line-height: 1;
            cursor: pointer;
            transition:
              transform 0.14s ease,
              background 0.14s ease,
              border-color 0.14s ease;
          }

          .resource-add > span {
            width: 100%;
            height: 100%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transform: translateY(-0.5px);
            font-size: 1.15rem;
            line-height: 1;
          }

          .resource-add:hover {
            transform: scale(1.04);
            border-color: rgba(var(--accent-rgb), 0.42);
            background: rgba(var(--accent-rgb), 0.14);
          }

          .resource-add.is-added {
            border-color: rgba(34, 197, 94, 0.2);
            background: rgba(34, 197, 94, 0.09);
            color: #22c55e;
          }

          .resource-add.is-added > span {
            font-size: 0.78rem;
          }

          .resource-add--camera:not(.is-added) {
            border-color: rgba(239, 68, 68, 0.18);
            background: rgba(239, 68, 68, 0.08);
            color: var(--vm-camera);
          }

          .resource-add--camera:not(.is-added):hover {
            border-color: rgba(239, 68, 68, 0.34);
            background: rgba(239, 68, 68, 0.13);
          }

          .library-empty,
          .inspector-empty {
            min-height: 180px;
            padding: 18px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 7px;
            text-align: center;
            color: var(--vm-text-3);
          }

          .library-empty--compact {
            min-height: 120px;
          }

          .library-empty__icon,
          .inspector-empty__icon {
            width: 44px;
            height: 44px;
            display: grid;
            place-items: center;
            margin-bottom: 4px;
            border: 1px solid var(--vm-border);
            border-radius: 12px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font-size: 1.1rem;
          }

          .library-empty strong,
          .inspector-empty strong {
            color: var(--vm-text-2);
            font-size: 0.78rem;
          }

          .library-empty p,
          .inspector-empty p {
            max-width: 210px;
            margin: 0;
            font-size: 0.68rem;
            line-height: 1.7;
          }

          .panel-help {
            padding: 10px;
            display: flex;
            align-items: flex-start;
            gap: 9px;
            border: 1px solid rgba(var(--accent-rgb), 0.14);
            border-radius: 11px;
            background: rgba(var(--accent-rgb), 0.05);
          }

          .panel-help > span {
            width: 24px;
            height: 24px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border-radius: 7px;
            background: rgba(var(--accent-rgb), 0.12);
            color: var(--accent);
            font-size: 0.72rem;
            font-weight: 800;
          }

          .panel-help strong {
            display: block;
            color: var(--vm-text-2);
            font-size: 0.7rem;
          }

          .panel-help p {
            margin: 3px 0 0;
            color: var(--vm-text-3);
            font-size: 0.62rem;
            line-height: 1.6;
          }

          .workspace {
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            overflow: hidden;
          }

          .workspace-topline,
          .workspace-status {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }

          .workspace-topline {
            min-height: 40px;
          }

          .workspace-topline > div:first-child {
            min-width: 0;
          }

          .workspace-topline strong {
            display: block;
            margin-top: 2px;
            overflow: hidden;
            color: var(--vm-text);
            font-size: 0.84rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .workspace-badges {
            gap: 6px;
          }

          .workspace-badges span {
            padding: 5px 8px;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            background: var(--vm-surface-2);
            color: var(--vm-text-3);
            font-size: 0.63rem;
            font-weight: 650;
          }

          .map-canvas {
            position: relative;
            flex: 1;
            min-height: 0;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 14px;
            background-color: var(--vm-surface-2);
            background-image:
              linear-gradient(rgba(100, 116, 139, 0.08) 1px, transparent 1px),
              linear-gradient(90deg, rgba(100, 116, 139, 0.08) 1px, transparent 1px);
            background-size: 20px 20px;
            cursor: default;
          }

          .visual-map-editor[data-theme="dark"] .map-canvas {
            background-image:
              linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
          }

          .map-canvas::after {
            content: "";
            position: absolute;
            inset: 0;
            pointer-events: none;
            box-shadow: inset 0 0 60px rgba(15, 23, 42, 0.035);
          }

          .map-canvas.is-dragging {
            cursor: grabbing;
          }

          .canvas-ruler {
            position: absolute;
            z-index: 9;
            display: flex;
            pointer-events: none;
            color: var(--vm-text-3);
            background: color-mix(in srgb, var(--vm-surface) 88%, transparent);
            backdrop-filter: blur(10px);
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.52rem;
          }

          .canvas-ruler--top {
            top: 0;
            right: 24px;
            left: 0;
            height: 24px;
            align-items: center;
            justify-content: space-around;
            border-bottom: 1px solid var(--vm-border);
          }

          .canvas-ruler--side {
            top: 24px;
            right: 0;
            bottom: 0;
            width: 24px;
            flex-direction: column;
            align-items: center;
            justify-content: space-around;
            border-left: 1px solid var(--vm-border);
          }

          .canvas-ruler--side span {
            transform: rotate(-90deg);
          }

          .canvas-ruler-corner {
            position: absolute;
            top: 0;
            right: 0;
            width: 24px;
            height: 24px;
            z-index: 10;
            border-bottom: 1px solid var(--vm-border);
            border-left: 1px solid var(--vm-border);
            background: var(--vm-surface-2);
            pointer-events: none;
          }

          .selection-dock {
            position: absolute;
            top: 36px;
            left: 50%;
            z-index: 25;
            min-width: 310px;
            min-height: 46px;
            padding: 6px 7px 6px 10px;
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid color-mix(in srgb, var(--vm-border) 82%, transparent);
            border-radius: 13px;
            background:
              linear-gradient(
                135deg,
                color-mix(in srgb, var(--vm-surface) 92%, rgba(var(--accent-rgb), 0.05)),
                color-mix(in srgb, var(--vm-surface) 96%, transparent)
              );
            box-shadow: 0 16px 38px rgba(15, 23, 42, 0.16);
            backdrop-filter: blur(22px) saturate(145%);
            transform: translateX(-50%);
          }

          .selection-dock__info {
            min-width: 0;
            display: flex;
            align-items: center;
            gap: 8px;
            flex: 1;
          }

          .dock-dot {
            width: 9px;
            height: 9px;
            flex: 0 0 auto;
            border-radius: 50%;
          }

          .dock-dot--section {
            background: var(--accent);
            box-shadow: 0 0 0 4px rgba(var(--accent-rgb), 0.1);
          }

          .dock-dot--camera {
            background: var(--vm-camera);
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.1);
          }

          .selection-dock__info div {
            min-width: 0;
          }

          .selection-dock__info small,
          .selection-dock__info strong {
            display: block;
          }

          .selection-dock__info small {
            color: var(--vm-text-3);
            font-size: 0.52rem;
          }

          .selection-dock__info strong {
            max-width: 140px;
            margin-top: 1px;
            overflow: hidden;
            color: var(--vm-text);
            font-size: 0.68rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .selection-dock__separator {
            width: 1px;
            height: 28px;
            background: var(--vm-border);
          }

          .selection-dock button {
            height: 31px;
            padding: 0 9px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.61rem;
            font-weight: 700;
            cursor: pointer;
          }

          .selection-dock button.is-danger {
            border-color: rgba(239, 68, 68, 0.18);
            background: rgba(239, 68, 68, 0.08);
            color: var(--vm-danger);
          }

          .canvas-empty {
            position: absolute;
            inset: 0;
            z-index: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 24px;
            pointer-events: none;
            text-align: center;
          }

          .canvas-empty__visual {
            position: relative;
            width: 84px;
            height: 84px;
            display: grid;
            place-items: center;
            margin-bottom: 6px;
            border: 1px solid var(--vm-border);
            border-radius: 24px;
            background: var(--vm-surface);
            box-shadow: var(--vm-shadow-soft);
            color: var(--accent);
            font-size: 1.7rem;
            font-weight: 800;
          }

          .canvas-empty__visual i {
            position: absolute;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: var(--vm-border-strong);
          }

          .canvas-empty__visual i:nth-child(2) { top: 16px; right: 14px; }
          .canvas-empty__visual i:nth-child(3) { bottom: 18px; left: 15px; }
          .canvas-empty__visual i:nth-child(4) { bottom: 13px; right: 22px; }

          .canvas-empty strong {
            color: var(--vm-text-2);
            font-size: 0.9rem;
          }

          .canvas-empty p {
            max-width: 360px;
            margin: 0;
            color: var(--vm-text-3);
            font-size: 0.72rem;
            line-height: 1.75;
          }

          .map-section,
          .map-camera {
            position: absolute;
            user-select: none;
          }

          .map-section {
            padding: 11px 12px;
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            justify-content: center;
            gap: 6px;
            box-sizing: border-box;
            border: 1.5px solid rgba(var(--accent-rgb), 0.38);
            border-radius: 8px;
            background:
              linear-gradient(
                145deg,
                rgba(var(--accent-rgb), 0.11),
                rgba(var(--accent-rgb), 0.055)
              );
            color: var(--vm-text);
            cursor: move;
            z-index: 2;
            box-shadow: 0 6px 18px rgba(var(--accent-rgb), 0.06);
            transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
          }

          .map-section:hover {
            border-color: rgba(var(--accent-rgb), 0.6);
            background: rgba(var(--accent-rgb), 0.11);
          }

          .map-section.is-selected {
            z-index: 15;
            border: 2px solid var(--accent);
            background: rgba(var(--accent-rgb), 0.15);
            box-shadow: 0 0 0 4px rgba(var(--accent-rgb), 0.09), 0 12px 28px rgba(var(--accent-rgb), 0.14);
          }

          .section-chip {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            color: var(--accent);
            font-size: 0.61rem;
            font-weight: 750;
          }

          .map-section > strong {
            width: 100%;
            overflow: hidden;
            font-size: 0.75rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .selection-label {
            position: absolute;
            top: -27px;
            right: 0;
            height: 22px;
            padding: 0 7px;
            display: inline-flex;
            align-items: center;
            border-radius: 6px;
            background: var(--accent);
            color: #fff;
            font-size: 0.58rem;
            font-weight: 700;
            pointer-events: none;
          }

          .map-camera {
            cursor: move;
            z-index: 2;
          }

          .map-camera.is-selected {
            z-index: 15;
          }

          .camera-fov {
            position: absolute;
            top: 50%;
            left: 50%;
            border-radius: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
            z-index: 0;
            filter: drop-shadow(0 0 7px rgba(239, 68, 68, 0.08));
          }

          .camera-direction {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 52px;
            height: 2px;
            z-index: 1;
            transform-origin: 0 50%;
            pointer-events: none;
          }

          .camera-direction i {
            position: absolute;
            right: 0;
            top: 50%;
            width: 0;
            height: 0;
            border-top: 5px solid transparent;
            border-bottom: 5px solid transparent;
            border-left: 8px solid var(--vm-camera);
            transform: translateY(-50%);
          }

          .camera-body {
            position: absolute;
            top: 50%;
            left: 50%;
            display: grid;
            place-items: center;
            border: 3px solid #fff;
            border-radius: 50%;
            background: var(--vm-camera);
            color: #fff;
            transform: translate(-50%, -50%);
            z-index: 3;
            box-shadow: 0 5px 14px rgba(239, 68, 68, 0.3);
            font-size: 0.85rem;
            transition: background 0.15s ease, box-shadow 0.15s ease;
          }

          .map-camera.is-selected .camera-body {
            background: #f59e0b;
            box-shadow: 0 0 0 5px rgba(245, 158, 11, 0.12), 0 6px 16px rgba(245, 158, 11, 0.28);
          }

          .camera-name {
            position: absolute;
            top: calc(100% + 9px);
            left: 50%;
            max-width: 150px;
            padding: 4px 7px;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 6px;
            background: color-mix(in srgb, var(--vm-surface) 92%, transparent);
            color: var(--vm-text-2);
            font-size: 0.6rem;
            font-weight: 700;
            text-overflow: ellipsis;
            white-space: nowrap;
            transform: translateX(-50%);
            pointer-events: none;
            backdrop-filter: blur(6px);
          }

          .workspace-status {
            min-height: 28px;
            color: var(--vm-text-3);
            font-size: 0.64rem;
          }

          .status-group {
            gap: 12px;
          }

          .status-group span {
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }

          .status-color {
            width: 7px;
            height: 7px;
            display: inline-block;
            border-radius: 50%;
          }

          .status-color--section { background: var(--accent); }
          .status-color--camera { background: var(--vm-camera); }

          .status-hint {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .inspector-panel {
            display: flex;
            flex-direction: column;
            overflow: hidden;
            transition: border-color 0.18s ease, box-shadow 0.18s ease;
          }

          .inspector-panel.has-selection {
            border-color: color-mix(in srgb, var(--accent) 26%, var(--vm-border));
            box-shadow:
              0 10px 30px rgba(15, 23, 42, 0.055),
              0 0 0 1px rgba(var(--accent-rgb), 0.035);
          }

          .inspector-heading {
            padding-bottom: 12px;
            border-bottom: 1px solid var(--vm-border);
          }

          .type-badge {
            height: 24px;
            padding: 0 8px;
            display: inline-flex;
            align-items: center;
            border-radius: 7px;
            font-size: 0.62rem;
            font-weight: 750;
          }

          .type-badge--section {
            background: var(--vm-section-soft);
            color: var(--vm-section);
          }

          .type-badge--camera {
            background: var(--vm-camera-soft);
            color: var(--vm-camera);
          }

          .inspector-content {
            min-height: 0;
            padding-top: 12px;
            display: flex;
            flex: 1;
            flex-direction: column;
            gap: 12px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .inspector-card {
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface-2);
          }

          .inspector-summary {
            padding: 10px;
            display: flex;
            align-items: center;
            gap: 9px;
          }

          .summary-icon {
            width: 38px;
            height: 38px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border-radius: 10px;
          }

          .summary-icon--section {
            background: var(--vm-section-soft);
            color: var(--vm-section);
          }

          .summary-icon--camera {
            background: var(--vm-camera-soft);
            color: var(--vm-camera);
          }

          .inspector-summary > div:last-child {
            min-width: 0;
          }

          .inspector-summary span {
            display: block;
            color: var(--vm-text-3);
            font-size: 0.62rem;
          }

          .inspector-summary strong {
            display: block;
            margin-top: 3px;
            overflow: hidden;
            color: var(--vm-text);
            font-size: 0.76rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .inspector-block {
            display: flex;
            flex-direction: column;
            gap: 8px;
          }

          .inspector-block__title {
            color: var(--vm-text-3);
            font-size: 0.64rem;
            font-weight: 700;
          }

          .metric-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 7px;
          }

          .metric {
            min-height: 54px;
            padding: 8px 9px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
          }

          .metric span,
          .property-list span {
            color: var(--vm-text-3);
            font-size: 0.61rem;
          }

          .metric strong {
            color: var(--vm-text);
            font-size: 0.74rem;
            direction: ltr;
            text-align: left;
          }

          .property-list {
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
          }

          .property-list > div {
            min-height: 38px;
            padding: 0 9px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }

          .property-list > div + div {
            border-top: 1px solid var(--vm-border);
          }

          .property-list strong {
            color: var(--vm-text);
            font-size: 0.68rem;
            direction: ltr;
          }

          .entity-id {
            min-height: 38px;
            padding: 0 10px;
            display: flex;
            align-items: center;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font-size: 0.7rem;
            direction: ltr;
          }

          .inspector-delete {
            min-height: 40px;
            border: 1px solid rgba(239, 68, 68, 0.22);
            border-radius: 10px;
            background: rgba(239, 68, 68, 0.08);
            color: var(--vm-danger);
            font: inherit;
            font-size: 0.72rem;
            font-weight: 750;
            cursor: pointer;
          }

          .inspector-note {
            margin: -3px 0 0;
            color: var(--vm-text-3);
            font-size: 0.6rem;
            line-height: 1.65;
          }

          @media (max-width: 1250px) {
            .editor-shell {
              grid-template-columns: 250px minmax(0, 1fr) 230px;
            }

            .context-meta {
              display: none;
            }
          }

          @media (max-width: 1050px) {
            .window-title-status {
              display: none;
            }

            .visual-map-editor {
              height: auto;
              min-height: calc(100dvh - 100px);
              overflow: visible;
            }

            .editor-shell {
              grid-template-columns: 240px minmax(0, 1fr);
              grid-template-areas:
                "resources workspace"
                "inspector workspace";
            }

            .resource-panel { grid-area: resources; min-height: 390px; }
            .workspace { grid-area: workspace; min-height: 650px; }
            .inspector-panel { grid-area: inspector; min-height: 300px; }
          }

          @media (max-width: 760px) {
            .visual-map-editor {
              padding: 8px;
            }

            .editor-toolbar {
              align-items: stretch;
              flex-direction: column;
            }

            .toolbar-actions {
              width: 100%;
            }

            .toolbar-btn {
              flex: 1;
            }

            .editor-shell {
              display: flex;
              flex-direction: column;
            }

            .resource-panel,
            .inspector-panel {
              min-height: 360px;
            }

            .workspace {
              min-height: 620px;
              order: -1;
            }

            .workspace-badges {
              display: none;
            }

            .workspace-status {
              align-items: flex-start;
              flex-direction: column;
            }
          }


          /* ===== Spatial editor tools ===== */
          .tool-strip,
          .view-strip {
            height: 38px;
            padding: 3px;
            display: inline-flex;
            align-items: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
          }

          .tool-button,
          .view-button,
          .zoom-readout {
            height: 30px;
            min-width: 30px;
            padding: 0 7px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.72rem;
            font-weight: 750;
            line-height: 1;
            cursor: pointer;
            transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
          }

          .tool-button:hover:not(:disabled),
          .view-button:hover,
          .zoom-readout:hover {
            background: var(--vm-surface);
            color: var(--vm-text);
          }

          .tool-button.is-active {
            background: var(--accent);
            color: #fff;
            box-shadow: 0 3px 10px rgba(var(--accent-rgb), 0.24);
          }

          .tool-button:disabled {
            opacity: 0.35;
            cursor: not-allowed;
          }

          .view-button {
            font-size: 1rem;
          }

          .view-button--wide {
            min-width: 38px;
            font-size: 0.58rem;
          }

          .zoom-readout {
            min-width: 52px;
            color: var(--vm-text);
            font-size: 0.61rem;
          }

          .toolbar-btn--compact {
            height: 34px;
            padding: 0 9px;
            font-size: 0.62rem;
          }

          .toolbar-btn.is-toggled {
            border-color: rgba(var(--accent-rgb), 0.28);
            background: rgba(var(--accent-rgb), 0.09);
            color: var(--accent);
          }

          .toolbar-btn.is-danger-toggle {
            border-color: rgba(245, 158, 11, 0.28);
            background: rgba(245, 158, 11, 0.1);
            color: #f59e0b;
          }

          .map-canvas.tool-room,
          .map-canvas.tool-wall,
          .map-canvas.tool-measure {
            cursor: crosshair;
          }

          .map-canvas.tool-pan,
          .map-canvas.is-panning {
            cursor: grab;
          }

          .map-canvas.is-panning {
            cursor: grabbing;
          }

          .canvas-world {
            position: absolute;
            inset: 0;
            z-index: 2;
            transform-origin: 0 0;
            will-change: transform;
          }

          .zoom-hud {
            position: absolute;
            right: 34px;
            bottom: 14px;
            z-index: 24;
            height: 34px;
            padding: 3px;
            display: flex;
            align-items: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: color-mix(in srgb, var(--vm-surface) 91%, transparent);
            box-shadow: 0 8px 22px rgba(15, 23, 42, 0.1);
            backdrop-filter: blur(16px);
          }

          .zoom-hud button {
            width: 27px;
            height: 27px;
            display: grid;
            place-items: center;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.95rem;
            cursor: pointer;
          }

          .zoom-hud button:hover {
            background: var(--vm-surface-2);
          }

          .zoom-hud span {
            min-width: 48px;
            color: var(--vm-text);
            font-size: 0.61rem;
            font-weight: 750;
            text-align: center;
          }

          .floor-room {
            position: absolute;
            z-index: 1;
            min-width: 20px;
            min-height: 20px;
            box-sizing: border-box;
            border: 2px solid color-mix(in srgb, var(--accent) 48%, var(--vm-border));
            border-radius: 4px;
            background:
              repeating-linear-gradient(
                135deg,
                rgba(var(--accent-rgb), 0.035) 0 6px,
                rgba(var(--accent-rgb), 0.065) 6px 12px
              );
            color: var(--vm-text-2);
            cursor: move;
          }

          .floor-room:hover {
            border-color: rgba(var(--accent-rgb), 0.72);
          }

          .floor-room.is-selected {
            z-index: 50;
            border-color: var(--accent);
            box-shadow:
              0 0 0 3px rgba(var(--accent-rgb), 0.09),
              0 12px 30px rgba(var(--accent-rgb), 0.12);
          }

          .floor-room--draft {
            z-index: 20;
            border-style: dashed;
            border-color: var(--accent);
            background: rgba(var(--accent-rgb), 0.08);
            pointer-events: none;
          }

          .floor-room__label {
            position: absolute;
            top: 8px;
            right: 8px;
            max-width: calc(100% - 16px);
            padding: 4px 7px;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 6px;
            background: color-mix(in srgb, var(--vm-surface) 88%, transparent);
            color: var(--vm-text-2);
            font-size: 0.59rem;
            font-weight: 700;
            text-overflow: ellipsis;
            white-space: nowrap;
            backdrop-filter: blur(8px);
          }

          .floor-room__size {
            position: absolute;
            bottom: 7px;
            left: 8px;
            color: var(--vm-text-3);
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 0.5rem;
          }

          .floor-line {
            position: absolute;
            z-index: 3;
            transform-origin: 0 50%;
            cursor: move;
          }

          .floor-line--wall {
            min-height: 8px;
            border-radius: 3px;
            background:
              linear-gradient(
                180deg,
                color-mix(in srgb, var(--vm-text) 82%, #ffffff 18%),
                color-mix(in srgb, var(--vm-text) 58%, #000000 42%)
              );
            box-shadow: 0 2px 4px rgba(15, 23, 42, 0.2);
          }

          .floor-line--measure {
            height: 2px !important;
            border-top: 2px dashed #3b82f6;
            background: transparent;
          }

          .floor-line--measure::before,
          .floor-line--measure::after {
            content: "";
            position: absolute;
            top: -5px;
            width: 2px;
            height: 10px;
            background: #3b82f6;
          }

          .floor-line--measure::before { left: 0; }
          .floor-line--measure::after { right: 0; }

          .floor-line.is-selected {
            z-index: 50;
            filter: drop-shadow(0 0 4px rgba(var(--accent-rgb), 0.45));
          }

          .floor-line--draft {
            z-index: 20;
            opacity: 0.72;
            pointer-events: none;
          }

          .measure-label {
            position: absolute;
            left: 50%;
            bottom: 7px;
            padding: 3px 6px;
            border: 1px solid rgba(59, 130, 246, 0.2);
            border-radius: 5px;
            background: color-mix(in srgb, var(--vm-surface) 92%, transparent);
            color: #3b82f6;
            font-size: 0.55rem;
            font-weight: 750;
            white-space: nowrap;
            transform: translateX(-50%) rotate(0deg);
            transform-origin: center;
            backdrop-filter: blur(8px);
          }

          .selection-dock--shape {
            top: 90px;
          }

          .shape-kind-dot {
            width: 9px;
            height: 9px;
            flex: 0 0 auto;
            border-radius: 50%;
          }

          .shape-kind-dot--room { background: var(--accent); }
          .shape-kind-dot--wall { background: var(--vm-text-2); }
          .shape-kind-dot--measure { background: #3b82f6; }

          .map-section.is-locked,
          .map-camera.is-locked,
          .floor-room.is-locked {
            cursor: default;
          }

          .minimap {
            position: absolute;
            left: 14px;
            bottom: 14px;
            z-index: 24;
            width: 166px;
            padding: 7px;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: color-mix(in srgb, var(--vm-surface) 91%, transparent);
            box-shadow: 0 10px 28px rgba(15, 23, 42, 0.12);
            backdrop-filter: blur(18px);
          }

          .minimap-title {
            height: 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--vm-text-3);
            font-size: 0.52rem;
          }

          .minimap-title strong {
            color: var(--vm-text-2);
            font-size: 0.52rem;
          }

          .minimap-stage {
            position: relative;
            height: 92px;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            background:
              linear-gradient(rgba(100, 116, 139, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(100, 116, 139, 0.05) 1px, transparent 1px),
              var(--vm-surface-2);
            background-size: 10px 10px;
          }

          .minimap-world {
            position: absolute;
            inset: 0 auto auto 0;
            width: 2000px;
            height: 1200px;
            transform: scale(0.075);
            transform-origin: 0 0;
          }

          .minimap-room,
          .minimap-item {
            position: absolute;
            display: block;
            box-sizing: border-box;
          }

          .minimap-room {
            border: 8px solid rgba(var(--accent-rgb), 0.45);
            background: rgba(var(--accent-rgb), 0.06);
          }

          .minimap-item--section {
            border-radius: 8px;
            background: var(--accent);
          }

          .minimap-item--camera {
            border-radius: 50%;
            background: var(--vm-camera);
          }

          .status-color--room {
            background: #8b5cf6;
          }

          .type-badge--shape-room,
          .summary-icon--shape-room {
            background: rgba(var(--accent-rgb), 0.1);
            color: var(--accent);
          }

          .type-badge--shape-wall,
          .summary-icon--shape-wall {
            background: var(--vm-surface-3);
            color: var(--vm-text-2);
          }

          .type-badge--shape-measure,
          .summary-icon--shape-measure {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
          }

          .property-input {
            width: 100%;
            height: 38px;
            padding: 0 10px;
            box-sizing: border-box;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            outline: 0;
            background: var(--vm-surface-2);
            color: var(--vm-text);
            font: inherit;
            font-size: 0.7rem;
          }

          .property-input:focus {
            border-color: rgba(var(--accent-rgb), 0.48);
            box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.08);
          }

          @media (max-width: 1350px) {
            .toolbar-actions {
              gap: 5px;
            }

            .toolbar-btn--compact {
              padding: 0 7px;
            }

            .tool-button {
              min-width: 28px;
            }

            .minimap {
              display: none;
            }
          }


          /* ===== Floor layers navigator ===== */
          .layers-navigator {
            margin-top: 10px;
            padding: 9px;
            flex: 0 0 auto;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface-2);
          }

          .layers-navigator__header {
            min-height: 34px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }

          .layers-navigator__header span,
          .layers-navigator__header strong {
            display: block;
          }

          .layers-navigator__header > div > span {
            color: var(--vm-text-3);
            font-size: 0.53rem;
          }

          .layers-navigator__header > div > strong {
            margin-top: 1px;
            color: var(--vm-text-2);
            font-size: 0.68rem;
          }

          .layers-count {
            min-width: 25px;
            height: 22px;
            padding: 0 6px;
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            background: var(--vm-surface);
            color: var(--vm-text-2);
            font-size: 0.58rem;
            font-weight: 750;
          }

          .layers-list {
            max-height: 145px;
            margin-top: 5px;
            padding-inline-end: 2px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .layer-row {
            width: 100%;
            min-height: 42px;
            padding: 5px 6px;
            display: grid;
            grid-template-columns: 30px minmax(0, 1fr) 16px;
            align-items: center;
            gap: 7px;
            border: 1px solid transparent;
            border-radius: 8px;
            background: transparent;
            color: var(--vm-text-2);
            font: inherit;
            text-align: right;
            cursor: pointer;
          }

          .layer-row:hover {
            border-color: var(--vm-border);
            background: var(--vm-surface);
          }

          .layer-row.is-active {
            border-color: rgba(var(--accent-rgb), 0.24);
            background: rgba(var(--accent-rgb), 0.08);
          }

          .layer-row__icon {
            width: 30px;
            height: 30px;
            display: grid;
            place-items: center;
            border-radius: 8px;
            font-size: 0.72rem;
            font-weight: 800;
          }

          .layer-row__icon--room {
            background: rgba(var(--accent-rgb), 0.1);
            color: var(--accent);
          }

          .layer-row__icon--wall {
            background: var(--vm-surface-3);
            color: var(--vm-text-2);
          }

          .layer-row__icon--measure {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
          }

          .layer-row__copy {
            min-width: 0;
          }

          .layer-row__copy strong,
          .layer-row__copy small {
            display: block;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .layer-row__copy strong {
            color: var(--vm-text);
            font-size: 0.64rem;
          }

          .layer-row__copy small {
            margin-top: 2px;
            color: var(--vm-text-3);
            font-size: 0.52rem;
          }

          .layer-row__action {
            color: var(--vm-text-3);
            font-size: 0.9rem;
            transform: rotate(180deg);
          }

          /* ===== Required room naming dialog ===== */
          .room-name-overlay {
            position: fixed;
            inset: 0;
            z-index: 10000;
            padding: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(15, 23, 42, 0.38);
            backdrop-filter: blur(7px);
          }

          .room-name-dialog {
            width: min(92vw, 430px);
            padding: 20px;
            display: grid;
            grid-template-columns: 46px minmax(0, 1fr);
            gap: 14px;
            border: 1px solid color-mix(in srgb, var(--vm-border) 78%, transparent);
            border-radius: 18px;
            background:
              linear-gradient(
                145deg,
                color-mix(in srgb, var(--vm-surface) 95%, rgba(var(--accent-rgb), 0.04)),
                var(--vm-surface)
              );
            box-shadow: 0 30px 90px rgba(15, 23, 42, 0.3);
          }

          .room-name-dialog__icon {
            width: 46px;
            height: 46px;
            display: grid;
            place-items: center;
            grid-row: span 1;
            border: 1px solid rgba(var(--accent-rgb), 0.22);
            border-radius: 13px;
            background: rgba(var(--accent-rgb), 0.1);
            color: var(--accent);
            font-size: 1.1rem;
            font-weight: 800;
          }

          .room-name-dialog__copy {
            min-width: 0;
          }

          .room-name-dialog__copy span {
            color: var(--vm-text-3);
            font-size: 0.57rem;
          }

          .room-name-dialog__copy h3 {
            margin: 2px 0 0;
            color: var(--vm-text);
            font-size: 1rem;
          }

          .room-name-dialog__copy p {
            margin: 5px 0 0;
            color: var(--vm-text-3);
            font-size: 0.66rem;
            line-height: 1.7;
          }

          .room-name-field,
          .room-name-size,
          .room-name-dialog__actions {
            grid-column: 1 / -1;
          }

          .room-name-field {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .room-name-field > span,
          .room-name-size > span {
            color: var(--vm-text-3);
            font-size: 0.62rem;
            font-weight: 650;
          }

          .room-name-field input {
            width: 100%;
            height: 44px;
            padding: 0 12px;
            box-sizing: border-box;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            outline: 0;
            background: var(--vm-surface-2);
            color: var(--vm-text);
            font: inherit;
            font-size: 0.78rem;
          }

          .room-name-field input:focus {
            border-color: rgba(var(--accent-rgb), 0.5);
            box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.09);
          }

          .room-name-size {
            min-height: 38px;
            padding: 0 10px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
          }

          .room-name-size strong {
            color: var(--vm-text-2);
            font-size: 0.68rem;
            direction: ltr;
          }

          .room-name-dialog__actions {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 8px;
          }

          .room-name-dialog__actions button {
            height: 39px;
            padding: 0 14px;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.7rem;
            font-weight: 700;
            cursor: pointer;
          }

          .room-name-dialog__actions button.is-primary {
            border-color: transparent;
            background: var(--accent);
            color: #fff;
          }

          .room-name-dialog__actions button:disabled {
            opacity: 0.45;
            cursor: not-allowed;
          }


          /* ===== Explicit layer editing ===== */
          .mode-switch,
          .layer-mode-switch {
            height: 36px;
            padding: 3px;
            display: inline-flex;
            align-items: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
          }

          .mode-switch button,
          .layer-mode-switch button {
            height: 28px;
            padding: 0 9px;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: var(--vm-text-3);
            font: inherit;
            font-size: 0.58rem;
            font-weight: 800;
            cursor: pointer;
          }

          .mode-switch button.is-active,
          .layer-mode-switch button.is-active {
            background: var(--vm-surface);
            color: var(--vm-text);
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
          }

          .mode-switch button.is-active {
            background: var(--accent);
            color: #fff;
          }

          .mode-switch button:disabled {
            opacity: 0.4;
            cursor: not-allowed;
          }

          .canvas-world.layer-floor .map-section,
          .canvas-world.layer-floor .map-camera {
            pointer-events: none !important;
            opacity: 0.28;
            filter: grayscale(0.35) saturate(0.55);
          }

          .canvas-world.layer-floor .floor-room,
          .canvas-world.layer-floor .floor-line {
            pointer-events: auto !important;
          }

          .canvas-world.layer-equipment .floor-room,
          .canvas-world.layer-equipment .floor-line {
            pointer-events: none !important;
            opacity: 0.32;
          }

          .canvas-world.layer-equipment .map-section,
          .canvas-world.layer-equipment .map-camera {
            pointer-events: auto !important;
          }

          .active-layer-banner {
            margin-top: 9px;
            padding: 8px 9px;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
            color: var(--vm-text-3);
            font-size: 0.57rem;
            line-height: 1.6;
          }

          .active-layer-banner--floor {
            border-color: rgba(var(--accent-rgb), 0.2);
            background: rgba(var(--accent-rgb), 0.06);
            color: var(--accent);
          }

          .active-layer-banner--equipment {
            border-color: rgba(239, 68, 68, 0.18);
            background: rgba(239, 68, 68, 0.05);
            color: #ef4444;
          }

          /* ===== 3D spatial scene ===== */
          .scene3d {
            position: relative;
            flex: 1;
            min-height: 0;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 14px;
            background:
              radial-gradient(circle at 50% 18%, rgba(var(--accent-rgb), 0.08), transparent 34rem),
              linear-gradient(180deg, #111827 0%, #0b1020 72%, #080c14 100%);
            cursor: grab;
            perspective: 1500px;
            perspective-origin: 50% 42%;
            user-select: none;
          }

          .scene3d.is-orbiting {
            cursor: grabbing;
          }

          .scene3d::before {
            content: "";
            position: absolute;
            inset: 0;
            pointer-events: none;
            background:
              linear-gradient(rgba(255, 255, 255, 0.018) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.018) 1px, transparent 1px);
            background-size: 32px 32px;
            mask-image: linear-gradient(to bottom, rgba(0,0,0,0.25), transparent 72%);
          }

          .scene3d-viewport {
            position: absolute;
            inset: 0;
            overflow: hidden;
            perspective: 1600px;
            transform-style: preserve-3d;
          }

          .scene3d-world {
            position: absolute;
            top: 55%;
            left: 50%;
            width: 1600px;
            height: 1000px;
            transform-style: preserve-3d;
            transform-origin: 50% 50%;
            transition: transform 0.12s ease-out;
          }

          .scene3d.is-orbiting .scene3d-world {
            transition: none;
          }

          .scene3d-floor {
            position: absolute;
            inset: 0;
            transform-style: preserve-3d;
            background:
              linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px),
              linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98));
            background-size: 40px 40px, 40px 40px, auto;
            border: 2px solid rgba(148, 163, 184, 0.18);
            box-shadow:
              0 0 0 1px rgba(255,255,255,0.025),
              0 60px 110px rgba(0,0,0,0.5);
          }

          .scene3d-grid {
            position: absolute;
            inset: 0;
            pointer-events: none;
            box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.34);
          }

          .room3d {
            position: absolute;
            transform-style: preserve-3d;
          }

          .room3d-top {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
            border: 2px solid rgba(var(--accent-rgb), 0.85);
            background:
              linear-gradient(
                135deg,
                rgba(var(--accent-rgb), 0.20),
                rgba(var(--accent-rgb), 0.08)
              );
            transform: translateZ(var(--room-h));
            box-shadow:
              inset 0 0 24px rgba(var(--accent-rgb), 0.08),
              0 0 18px rgba(var(--accent-rgb), 0.08);
            backface-visibility: visible;
          }

          .room3d-top span {
            max-width: 80%;
            padding: 5px 8px;
            overflow: hidden;
            border: 1px solid rgba(255,255,255,0.13);
            border-radius: 6px;
            background: rgba(15, 23, 42, 0.72);
            color: #f8fafc;
            font-size: 0.65rem;
            font-weight: 750;
            text-overflow: ellipsis;
            white-space: nowrap;
            transform: rotateZ(0deg);
          }

          .room3d-wall {
            position: absolute;
            background:
              linear-gradient(
                180deg,
                rgba(var(--accent-rgb), 0.46),
                rgba(var(--accent-rgb), 0.16)
              );
            border: 1px solid rgba(var(--accent-rgb), 0.36);
            transform-style: preserve-3d;
            backface-visibility: visible;
          }

          .room3d-wall--front,
          .room3d-wall--back {
            left: 0;
            width: 100%;
            height: var(--room-h);
          }

          .room3d-wall--front {
            bottom: 0;
            transform-origin: 50% 100%;
            transform: rotateX(-90deg);
          }

          .room3d-wall--back {
            top: 0;
            transform-origin: 50% 0;
            transform: rotateX(90deg);
          }

          .room3d-wall--left,
          .room3d-wall--right {
            top: 0;
            width: var(--room-h);
            height: 100%;
          }

          .room3d-wall--left {
            left: 0;
            transform-origin: 0 50%;
            transform: rotateY(-90deg);
          }

          .room3d-wall--right {
            right: 0;
            transform-origin: 100% 50%;
            transform: rotateY(90deg);
          }

          .wall3d {
            position: absolute;
            transform-origin: 0 50%;
            transform-style: preserve-3d;
            background:
              linear-gradient(
                180deg,
                rgba(226, 232, 240, 0.9),
                rgba(100, 116, 139, 0.7)
              );
            box-shadow:
              0 calc(var(--wall-h) * -0.4) 0 rgba(148, 163, 184, 0.16),
              0 10px 18px rgba(0,0,0,0.3);
          }

          .section3d {
            position: absolute;
            z-index: 2;
            padding: 7px 9px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            box-sizing: border-box;
            border: 2px solid rgba(139, 92, 246, 0.7);
            border-radius: 8px;
            background:
              linear-gradient(
                145deg,
                rgba(139, 92, 246, 0.34),
                rgba(91, 33, 182, 0.18)
              );
            color: #ede9fe;
            transform: translateZ(18px);
            box-shadow:
              0 0 0 1px rgba(255,255,255,0.04),
              0 12px 22px rgba(0,0,0,0.28);
          }

          .section3d span {
            font-size: 0.7rem;
          }

          .section3d strong {
            max-width: 90%;
            overflow: hidden;
            font-size: 0.58rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .camera3d {
            position: absolute;
            width: 1px;
            height: 1px;
            z-index: 6;
            transform-style: preserve-3d;
          }

          .camera3d-pole {
            position: absolute;
            left: -3px;
            bottom: 0;
            width: 6px;
            height: 34px;
            border-radius: 3px;
            background: linear-gradient(90deg, #64748b, #e2e8f0, #475569);
            transform-origin: bottom;
            transform: rotateX(-90deg);
          }

          .camera3d-head {
            position: absolute;
            left: -16px;
            top: -11px;
            width: 32px;
            height: 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid rgba(255,255,255,0.72);
            border-radius: 7px;
            background: linear-gradient(145deg, #ef4444, #b91c1c);
            color: #fff;
            box-shadow: 0 7px 16px rgba(239, 68, 68, 0.3);
            transform: translateZ(34px);
          }

          .camera3d-head span {
            font-size: 0.5rem;
          }

          .camera3d-head i {
            position: absolute;
            right: -13px;
            width: 15px;
            height: 8px;
            border-radius: 0 5px 5px 0;
            background: #ef4444;
          }

          .camera3d-fov {
            position: absolute;
            left: 30px;
            top: 50%;
            transform-origin: 0 50%;
            transform: translateY(-50%) translateZ(34px);
            clip-path: polygon(0 50%, 100% 0, 100% 100%);
            background:
              linear-gradient(
                90deg,
                rgba(239, 68, 68, 0.32),
                rgba(239, 68, 68, 0.035)
              );
            border-right: 1px solid rgba(239,68,68,0.16);
            pointer-events: none;
          }

          .camera3d-label {
            position: absolute;
            top: 18px;
            left: 0;
            max-width: 130px;
            padding: 4px 7px;
            overflow: hidden;
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 6px;
            background: rgba(15,23,42,0.8);
            color: #e2e8f0;
            font-size: 0.5rem;
            text-overflow: ellipsis;
            white-space: nowrap;
            transform: translate(-50%, 0) translateZ(35px);
          }

          .scene3d-toolbar {
            position: absolute;
            top: 14px;
            left: 50%;
            z-index: 40;
            min-height: 44px;
            padding: 5px 7px;
            display: flex;
            align-items: center;
            gap: 7px;
            border: 1px solid rgba(148, 163, 184, 0.18);
            border-radius: 13px;
            background: rgba(15, 23, 42, 0.78);
            box-shadow: 0 15px 40px rgba(0,0,0,0.28);
            backdrop-filter: blur(18px) saturate(135%);
            transform: translateX(-50%);
          }

          .scene3d-toolbar__group {
            display: flex;
            align-items: center;
            gap: 3px;
          }

          .scene3d-toolbar button {
            height: 31px;
            min-width: 31px;
            padding: 0 8px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border: 1px solid rgba(148, 163, 184, 0.12);
            border-radius: 8px;
            background: rgba(255,255,255,0.055);
            color: #e2e8f0;
            font: inherit;
            font-size: 0.68rem;
            cursor: pointer;
          }

          .scene3d-toolbar button:hover {
            background: rgba(255,255,255,0.1);
          }

          .scene3d-toolbar__group > span {
            min-width: 46px;
            color: #cbd5e1;
            font-size: 0.57rem;
            font-weight: 700;
            text-align: center;
          }

          .scene3d-toolbar__separator {
            width: 1px;
            height: 28px;
            background: rgba(148,163,184,0.16);
          }

          .height-control {
            display: flex;
            align-items: center;
            gap: 7px;
            color: #94a3b8;
            font-size: 0.54rem;
          }

          .height-control input {
            width: 82px;
            accent-color: var(--accent);
          }

          .height-control strong {
            min-width: 24px;
            color: #e2e8f0;
            font-size: 0.56rem;
          }

          .scene3d-reset {
            min-width: 74px !important;
          }

          .scene3d-help {
            position: absolute;
            top: 72px;
            left: 50%;
            z-index: 35;
            display: flex;
            align-items: center;
            gap: 8px;
            color: #64748b;
            transform: translateX(-50%);
            pointer-events: none;
          }

          .scene3d-help strong {
            color: #cbd5e1;
            font-size: 0.59rem;
          }

          .scene3d-help span {
            font-size: 0.52rem;
          }

          .scene3d-legend {
            position: absolute;
            right: 14px;
            bottom: 14px;
            z-index: 40;
            min-height: 36px;
            padding: 5px 9px;
            display: flex;
            align-items: center;
            gap: 10px;
            border: 1px solid rgba(148, 163, 184, 0.16);
            border-radius: 10px;
            background: rgba(15, 23, 42, 0.78);
            color: #94a3b8;
            font-size: 0.52rem;
            backdrop-filter: blur(16px);
          }

          .scene3d-legend span {
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }

          .scene3d-legend i {
            width: 7px;
            height: 7px;
            border-radius: 2px;
          }

          .legend-room { background: var(--accent); }
          .legend-section { background: #8b5cf6; }
          .legend-camera { background: #ef4444; border-radius: 50% !important; }

          @media (max-width: 1500px) {
            .layer-mode-switch button {
              padding: 0 6px;
            }

            .scene3d-toolbar {
              max-width: calc(100% - 24px);
              overflow-x: auto;
              scrollbar-width: none;
            }
          }


          /* ===== Building floors ===== */
          .floor-manager {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid var(--vm-border);
          }

          .floor-manager__head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }

          .floor-manager__head span,
          .floor-manager__head strong {
            display: block;
          }

          .floor-manager__head span {
            color: var(--vm-text-3);
            font-size: 0.53rem;
          }

          .floor-manager__head strong {
            margin-top: 1px;
            color: var(--vm-text-2);
            font-size: 0.67rem;
          }

          .floor-manager__head button {
            width: 28px;
            height: 28px;
            padding: 0;
            display: grid;
            place-items: center;
            border: 1px solid rgba(var(--accent-rgb), 0.22);
            border-radius: 8px;
            background: rgba(var(--accent-rgb), 0.08);
            color: var(--accent);
            font: inherit;
            font-size: 0.95rem;
            cursor: pointer;
          }

          .floor-list {
            max-height: 125px;
            margin-top: 7px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .floor-row {
            width: 100%;
            min-height: 40px;
            padding: 4px 6px;
            display: grid;
            grid-template-columns: 28px minmax(0, 1fr) 16px;
            align-items: center;
            gap: 7px;
            border: 1px solid transparent;
            border-radius: 8px;
            background: transparent;
            color: var(--vm-text-2);
            font: inherit;
            text-align: right;
            cursor: pointer;
          }

          .floor-row:hover {
            border-color: var(--vm-border);
            background: var(--vm-surface-2);
          }

          .floor-row.is-active {
            border-color: rgba(var(--accent-rgb), 0.22);
            background: rgba(var(--accent-rgb), 0.08);
          }

          .floor-row__level {
            width: 28px;
            height: 28px;
            display: grid;
            place-items: center;
            border-radius: 7px;
            background: var(--vm-surface-3);
            color: var(--vm-text-2);
            font-size: 0.58rem;
            font-weight: 800;
          }

          .floor-row.is-active .floor-row__level {
            background: var(--accent);
            color: #fff;
          }

          .floor-row__copy {
            min-width: 0;
          }

          .floor-row__copy strong,
          .floor-row__copy small {
            display: block;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .floor-row__copy strong {
            color: var(--vm-text);
            font-size: 0.61rem;
          }

          .floor-row__copy small {
            margin-top: 1px;
            color: var(--vm-text-3);
            font-size: 0.49rem;
          }

          .floor-row__chevron {
            color: var(--vm-text-3);
            transform: rotate(180deg);
          }

          .floor-name-edit {
            margin-top: 7px;
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .floor-name-edit span {
            color: var(--vm-text-3);
            font-size: 0.51rem;
          }

          .floor-name-edit input {
            height: 31px;
            padding: 0 8px;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            outline: none;
            background: var(--vm-surface-2);
            color: var(--vm-text);
            font: inherit;
            font-size: 0.62rem;
          }

          /* ===== Spatial equipment palette ===== */
          .equipment-palette {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px;
          }

          .equipment-palette__item {
            min-height: 72px;
            padding: 8px 7px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            cursor: pointer;
          }

          .equipment-palette__item:hover {
            border-color: rgba(var(--accent-rgb), 0.32);
            background: rgba(var(--accent-rgb), 0.055);
            transform: translateY(-1px);
          }

          .equipment-palette__item > span {
            font-size: 1rem;
          }

          .equipment-palette__item strong {
            color: var(--vm-text);
            font-size: 0.59rem;
          }

          .equipment-palette__item small {
            color: var(--vm-text-3);
            font-size: 0.46rem;
          }

          .building-outline2d {
            position: absolute;
            z-index: 0;
            box-sizing: border-box;
            border: 2px dashed color-mix(in srgb, var(--vm-border-strong) 76%, transparent);
            border-radius: 12px;
            background:
              linear-gradient(
                135deg,
                color-mix(in srgb, var(--vm-surface) 84%, transparent),
                color-mix(in srgb, var(--vm-surface-2) 64%, transparent)
              );
            box-shadow:
              inset 0 0 0 8px color-mix(in srgb, var(--vm-border) 16%, transparent),
              0 18px 45px rgba(15, 23, 42, 0.04);
            pointer-events: none;
          }

          .building-outline2d__title {
            position: absolute;
            top: 10px;
            left: 12px;
            padding: 6px 9px;
            display: flex;
            align-items: center;
            gap: 7px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: color-mix(in srgb, var(--vm-surface) 91%, transparent);
            backdrop-filter: blur(10px);
          }

          .building-outline2d__title span {
            font-size: 0.82rem;
          }

          .building-outline2d__title strong,
          .building-outline2d__title small {
            display: block;
          }

          .building-outline2d__title strong {
            color: var(--vm-text);
            font-size: 0.59rem;
          }

          .building-outline2d__title small {
            margin-top: 1px;
            color: var(--vm-text-3);
            font-size: 0.48rem;
          }

          .building-outline2d__corners i {
            position: absolute;
            width: 14px;
            height: 14px;
            border-color: var(--accent);
            opacity: 0.5;
          }

          .building-outline2d__corners i:nth-child(1) {
            top: -2px; left: -2px; border-top: 2px solid; border-left: 2px solid;
          }
          .building-outline2d__corners i:nth-child(2) {
            top: -2px; right: -2px; border-top: 2px solid; border-right: 2px solid;
          }
          .building-outline2d__corners i:nth-child(3) {
            bottom: -2px; left: -2px; border-bottom: 2px solid; border-left: 2px solid;
          }
          .building-outline2d__corners i:nth-child(4) {
            bottom: -2px; right: -2px; border-bottom: 2px solid; border-right: 2px solid;
          }

          .spatial-equipment {
            position: absolute;
            z-index: 12;
            padding: 3px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
            border: 1.5px solid #14b8a6;
            border-radius: 7px;
            background: color-mix(in srgb, #14b8a6 12%, var(--vm-surface));
            color: #0f766e;
            cursor: move;
            user-select: none;
            box-shadow: 0 4px 10px rgba(15, 118, 110, 0.12);
          }

          .visual-map-editor[data-theme="dark"] .spatial-equipment {
            color: #5eead4;
          }

          .spatial-equipment.is-selected {
            z-index: 55;
            border-color: #14b8a6;
            box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.12), 0 10px 24px rgba(15,118,110,0.18);
          }

          .spatial-equipment__icon {
            font-size: 0.75rem;
            line-height: 1;
          }

          .spatial-equipment__label {
            position: absolute;
            top: calc(100% + 4px);
            left: 50%;
            max-width: 100px;
            padding: 2px 5px;
            overflow: hidden;
            border-radius: 4px;
            background: color-mix(in srgb, var(--vm-surface) 92%, transparent);
            color: var(--vm-text-2);
            font-size: 0.45rem;
            font-weight: 700;
            text-overflow: ellipsis;
            white-space: nowrap;
            transform: translateX(-50%);
            pointer-events: none;
          }

          .canvas-world.layer-equipment .spatial-equipment,
          .canvas-world.layer-floor .spatial-equipment {
            pointer-events: auto !important;
          }

          .wall-height-editor {
            min-height: 42px;
            padding: 0 8px;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 38px;
            align-items: center;
            gap: 8px;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface-2);
          }

          .wall-height-editor input {
            width: 100%;
            accent-color: var(--accent);
          }

          .wall-height-editor strong {
            color: var(--vm-text-2);
            font-size: 0.61rem;
            text-align: center;
          }

          .type-badge--equipment,
          .summary-icon--equipment {
            background: rgba(20, 184, 166, 0.1);
            color: #14b8a6;
          }

          /* ===== 3D stacked building + walkthrough ===== */
          .building3d-stack {
            position: absolute;
            inset: 0;
            transform-style: preserve-3d;
          }

          .building-floor3d {
            position: absolute;
            inset: 0;
            transform-style: preserve-3d;
            transition: opacity 0.2s ease, filter 0.2s ease;
          }

          .building-floor3d:not(.is-active) {
            filter: saturate(0.55);
          }

          .building-floor3d.is-active {
            filter: saturate(1.12) brightness(1.04);
          }

          .scene3d-floor {
            position: absolute !important;
            right: auto !important;
            bottom: auto !important;
            transform-style: preserve-3d;
          }

          .floor3d-nameplate {
            position: absolute;
            top: 12px;
            left: 12px;
            padding: 6px 8px;
            display: flex;
            flex-direction: column;
            gap: 1px;
            border: 1px solid rgba(255,255,255,0.12);
            border-radius: 7px;
            background: rgba(15,23,42,0.72);
            color: #e2e8f0;
            transform: translateZ(5px);
          }

          .floor3d-nameplate span {
            color: #94a3b8;
            font-size: 0.46rem;
          }

          .floor3d-nameplate strong {
            font-size: 0.56rem;
          }

          .scene3d-navmode {
            height: 31px;
            padding: 2px;
            display: inline-flex;
            align-items: center;
            gap: 2px;
            border: 1px solid rgba(148,163,184,0.14);
            border-radius: 8px;
            background: rgba(255,255,255,0.035);
          }

          .scene3d-navmode button {
            min-width: 46px !important;
            height: 27px !important;
            border: 0 !important;
            background: transparent !important;
            color: #94a3b8 !important;
            font-size: 0.54rem !important;
          }

          .scene3d-navmode button.is-active {
            background: var(--accent) !important;
            color: #fff !important;
          }

          .scene3d-floor-select {
            height: 31px;
            min-width: 100px;
            padding: 0 7px;
            border: 1px solid rgba(148,163,184,0.14);
            border-radius: 8px;
            outline: none;
            background: rgba(255,255,255,0.055);
            color: #e2e8f0;
            font: inherit;
            font-size: 0.56rem;
          }

          .scene3d-floor-select option {
            background: #0f172a;
            color: #e2e8f0;
          }

          .scene3d.is-walkthrough {
            perspective: 900px;
            perspective-origin: 50% 50%;
            cursor: crosshair;
          }

          .scene3d.is-walkthrough .scene3d-world {
            top: 50%;
            transition: none;
          }

          .scene3d.is-walkthrough .room3d-top {
            opacity: 0.08;
          }

          .scene3d.is-walkthrough .building-floor3d:not(.is-active) {
            pointer-events: none;
          }

          .equipment3d {
            position: absolute;
            z-index: 8;
            padding: 4px;
            display: flex;
            align-items: center;
            justify-content: center;
            transform-style: preserve-3d;
            border: 1px solid rgba(45, 212, 191, 0.48);
            border-radius: 6px;
            background: linear-gradient(145deg, rgba(20,184,166,0.55), rgba(15,118,110,0.38));
            color: #ecfeff;
            box-shadow: 0 5px 12px rgba(0,0,0,0.24);
          }

          .equipment3d > span {
            font-size: 0.64rem;
          }

          .equipment3d > small {
            position: absolute;
            top: calc(100% + 4px);
            left: 50%;
            padding: 2px 4px;
            border-radius: 4px;
            background: rgba(15,23,42,0.76);
            color: #cbd5e1;
            font-size: 0.42rem;
            white-space: nowrap;
            transform: translateX(-50%);
          }

          .equipment3d--rack {
            transform-style: preserve-3d;
            background: linear-gradient(145deg, #334155, #0f172a);
            border-color: #64748b;
          }

          .equipment3d--extinguisher {
            background: linear-gradient(145deg, #ef4444, #991b1b);
            border-color: #f87171;
          }

          .equipment3d--access {
            background: linear-gradient(145deg, #3b82f6, #1d4ed8);
            border-color: #60a5fa;
          }

          @media (max-width: 1380px) {
            .floor-manager {
              max-height: 245px;
              overflow-y: auto;
              scrollbar-width: thin;
            }

            .equipment-palette {
              grid-template-columns: 1fr;
            }
          }


          .floor-height-edit {
            margin-top: 7px;
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .floor-height-edit > span {
            color: var(--vm-text-3);
            font-size: 0.51rem;
          }

          .floor-height-edit > div {
            min-height: 32px;
            padding: 0 7px;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 36px;
            align-items: center;
            gap: 6px;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            background: var(--vm-surface-2);
          }

          .floor-height-edit input {
            width: 100%;
            accent-color: var(--accent);
          }

          .floor-height-edit strong {
            color: var(--vm-text-2);
            font-size: 0.53rem;
            text-align: center;
          }

          .building-floor-shell {
            position: absolute;
            z-index: 0;
            transform-style: preserve-3d;
            pointer-events: none;
          }

          .building-floor-shell > div {
            position: absolute;
            box-sizing: border-box;
            border: 1px solid rgba(148, 163, 184, 0.16);
            background:
              linear-gradient(
                180deg,
                rgba(148, 163, 184, 0.17),
                rgba(51, 65, 85, 0.08)
              );
            backdrop-filter: blur(1px);
            backface-visibility: visible;
          }

          .building-floor-shell__front,
          .building-floor-shell__back {
            left: 0;
            width: 100%;
            height: var(--building-floor-h);
          }

          .building-floor-shell__front {
            bottom: 0;
            transform-origin: 50% 100%;
            transform: rotateX(-90deg);
          }

          .building-floor-shell__back {
            top: 0;
            transform-origin: 50% 0;
            transform: rotateX(90deg);
          }

          .building-floor-shell__left,
          .building-floor-shell__right {
            top: 0;
            width: var(--building-floor-h);
            height: 100%;
          }

          .building-floor-shell__left {
            left: 0;
            transform-origin: 0 50%;
            transform: rotateY(-90deg);
          }

          .building-floor-shell__right {
            right: 0;
            transform-origin: 100% 50%;
            transform: rotateY(90deg);
          }

          .building-floor3d:not(.is-active) .building-floor-shell > div {
            background: rgba(100, 116, 139, 0.07);
          }

          .scene3d.is-walkthrough .building-floor-shell > div {
            background: rgba(100, 116, 139, 0.035);
            border-color: rgba(148, 163, 184, 0.08);
          }

          .walk-controls {
            position: absolute;
            left: 18px;
            bottom: 18px;
            z-index: 48;
            width: 154px;
            height: 150px;
            display: grid;
            grid-template-columns: repeat(3, 42px);
            grid-template-rows: repeat(3, 38px) 26px;
            gap: 4px;
            align-items: center;
            justify-content: center;
            padding: 8px;
            box-sizing: border-box;
            border: 1px solid rgba(148, 163, 184, 0.16);
            border-radius: 14px;
            background: rgba(15, 23, 42, 0.78);
            box-shadow: 0 15px 35px rgba(0,0,0,0.26);
            backdrop-filter: blur(18px);
          }

          .walk-controls button {
            width: 42px;
            height: 38px;
            border: 1px solid rgba(148, 163, 184, 0.16);
            border-radius: 8px;
            background: rgba(255,255,255,0.055);
            color: #e2e8f0;
            font: inherit;
            font-size: 0.62rem;
            font-weight: 800;
            cursor: pointer;
          }

          .walk-controls button:hover {
            background: rgba(255,255,255,0.11);
          }

          .walk-controls__forward { grid-column: 2; grid-row: 1; }
          .walk-controls__left { grid-column: 1; grid-row: 2; }
          .walk-controls__back { grid-column: 2; grid-row: 2; }
          .walk-controls__right { grid-column: 3; grid-row: 2; }
          .walk-controls__down { grid-column: 1; grid-row: 3; }
          .walk-controls__up { grid-column: 3; grid-row: 3; }

          .walk-controls__position {
            grid-column: 1 / -1;
            grid-row: 4;
            color: #64748b;
            font-size: 0.45rem;
            text-align: center;
            direction: ltr;
          }


          /* ===== Camera precision sizing ===== */
          .camera-size-editor {
            padding: 9px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface-2);
          }

          .camera-size-editor__top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }

          .camera-size-editor__top span {
            color: var(--vm-text-3);
            font-size: 0.58rem;
          }

          .camera-size-editor__top strong {
            color: var(--vm-text);
            font-size: 0.62rem;
            direction: ltr;
          }

          .camera-size-editor > input {
            width: 100%;
            accent-color: var(--accent);
          }

          .camera-size-presets {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
          }

          .camera-size-presets button {
            min-height: 29px;
            padding: 0 5px;
            border: 1px solid var(--vm-border);
            border-radius: 7px;
            background: var(--vm-surface);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.52rem;
            font-weight: 700;
            cursor: pointer;
          }

          .camera-size-presets button:hover {
            border-color: rgba(var(--accent-rgb), 0.34);
            background: rgba(var(--accent-rgb), 0.06);
            color: var(--accent);
          }

          .camera-live-button {
            width: 100%;
            min-height: 54px;
            padding: 8px 10px;
            display: grid;
            grid-template-columns: 28px minmax(0, 1fr) 18px;
            align-items: center;
            gap: 9px;
            border: 1px solid rgba(239, 68, 68, 0.2);
            border-radius: 11px;
            background:
              linear-gradient(
                135deg,
                rgba(239, 68, 68, 0.1),
                rgba(239, 68, 68, 0.035)
              );
            color: var(--vm-text);
            font: inherit;
            text-align: right;
            cursor: pointer;
            transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
          }

          .camera-live-button:hover {
            transform: translateY(-1px);
            border-color: rgba(239, 68, 68, 0.38);
            background:
              linear-gradient(
                135deg,
                rgba(239, 68, 68, 0.14),
                rgba(239, 68, 68, 0.055)
              );
          }

          .camera-live-button__pulse {
            position: relative;
            width: 12px;
            height: 12px;
            justify-self: center;
            border-radius: 50%;
            background: #ef4444;
            box-shadow: 0 0 0 5px rgba(239, 68, 68, 0.1);
          }

          .camera-live-button__pulse::after {
            content: "";
            position: absolute;
            inset: -5px;
            border: 1px solid rgba(239, 68, 68, 0.38);
            border-radius: 50%;
            animation: livePulse 1.8s ease-out infinite;
          }

          .camera-live-button__copy {
            min-width: 0;
          }

          .camera-live-button__copy strong,
          .camera-live-button__copy small {
            display: block;
          }

          .camera-live-button__copy strong {
            color: var(--vm-text);
            font-size: 0.64rem;
          }

          .camera-live-button__copy small {
            margin-top: 2px;
            color: var(--vm-text-3);
            font-size: 0.5rem;
            line-height: 1.45;
          }

          .camera-live-button__arrow {
            color: #ef4444;
            font-size: 1rem;
            transform: rotate(180deg);
          }

          .selection-dock button.is-live {
            border-color: rgba(239, 68, 68, 0.2);
            background: rgba(239, 68, 68, 0.09);
            color: #ef4444;
          }

          .camera3d {
            cursor: pointer;
          }

          .camera3d:hover .camera3d-head {
            box-shadow:
              0 0 0 5px rgba(239, 68, 68, 0.12),
              0 9px 20px rgba(239, 68, 68, 0.38);
          }

          /* ===== Live camera modal ===== */
          .live-preview-overlay {
            position: fixed;
            inset: 0;
            z-index: 12000;
            padding: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(2, 6, 23, 0.72);
            backdrop-filter: blur(12px) saturate(125%);
          }

          .live-preview-dialog {
            width: min(94vw, 1120px);
            height: min(86vh, 760px);
            min-height: 480px;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            overflow: hidden;
            border: 1px solid rgba(148, 163, 184, 0.18);
            border-radius: 20px;
            background: #090e17;
            box-shadow:
              0 40px 120px rgba(0, 0, 0, 0.55),
              0 0 0 1px rgba(255, 255, 255, 0.025);
          }

          .live-preview-header {
            min-height: 62px;
            padding: 9px 12px 9px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            background:
              linear-gradient(
                135deg,
                rgba(30, 41, 59, 0.92),
                rgba(15, 23, 42, 0.96)
              );
          }

          .live-preview-title,
          .live-preview-actions,
          .live-status {
            display: flex;
            align-items: center;
          }

          .live-preview-title {
            min-width: 0;
            gap: 10px;
          }

          .live-preview-title__icon {
            width: 38px;
            height: 38px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border: 1px solid rgba(239, 68, 68, 0.24);
            border-radius: 10px;
            background: rgba(239, 68, 68, 0.1);
            color: #ef4444;
            font-size: 0.88rem;
          }

          .live-preview-title > div {
            min-width: 0;
          }

          .live-preview-title span:not(.live-preview-title__icon),
          .live-preview-title strong {
            display: block;
          }

          .live-preview-title span:not(.live-preview-title__icon) {
            color: #64748b;
            font-size: 0.5rem;
            font-weight: 800;
            letter-spacing: 0.08em;
          }

          .live-preview-title strong {
            max-width: min(55vw, 560px);
            margin-top: 2px;
            overflow: hidden;
            color: #f8fafc;
            font-size: 0.78rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .live-preview-actions {
            gap: 9px;
          }

          .live-status {
            gap: 6px;
            color: #fca5a5;
            font-size: 0.58rem;
            font-weight: 750;
          }

          .live-status i {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #ef4444;
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.12);
            animation: liveDot 1.35s ease-in-out infinite;
          }

          .live-preview-close {
            width: 36px;
            height: 36px;
            padding: 0;
            display: grid;
            place-items: center;
            border: 1px solid rgba(148, 163, 184, 0.14);
            border-radius: 9px;
            background: rgba(255, 255, 255, 0.045);
            color: #cbd5e1;
            font: inherit;
            font-size: 1.15rem;
            cursor: pointer;
          }

          .live-preview-close:hover {
            background: rgba(239, 68, 68, 0.12);
            border-color: rgba(239, 68, 68, 0.22);
            color: #fecaca;
          }

          .live-preview-stage {
            position: relative;
            min-height: 0;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            background:
              radial-gradient(circle at center, #111827 0%, #05080d 72%);
          }

          .live-preview-stage :global(> *) {
            width: 100%;
            height: 100%;
          }

          .live-preview-stage :global(video),
          .live-preview-stage :global(canvas),
          .live-preview-stage :global(img) {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }

          .live-preview-footer {
            min-height: 54px;
            padding: 8px 14px;
            display: flex;
            align-items: center;
            gap: 18px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
            background: rgba(15, 23, 42, 0.96);
          }

          .live-preview-footer > div span,
          .live-preview-footer > div strong {
            display: block;
          }

          .live-preview-footer > div span {
            color: #64748b;
            font-size: 0.48rem;
          }

          .live-preview-footer > div strong {
            margin-top: 2px;
            max-width: 240px;
            overflow: hidden;
            color: #cbd5e1;
            font-size: 0.55rem;
            text-overflow: ellipsis;
            white-space: nowrap;
            direction: ltr;
          }

          .live-preview-note {
            margin-inline-start: auto;
            color: #64748b;
            font-size: 0.5rem;
          }

          @keyframes livePulse {
            0% { transform: scale(0.75); opacity: 0.8; }
            70%, 100% { transform: scale(1.7); opacity: 0; }
          }

          @keyframes liveDot {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.42; }
          }

          @media (max-width: 720px) {
            .live-preview-overlay {
              padding: 10px;
            }

            .live-preview-dialog {
              width: 100%;
              height: min(88vh, 680px);
              min-height: 420px;
              border-radius: 14px;
            }

            .live-preview-footer {
              align-items: flex-start;
              flex-direction: column;
              gap: 6px;
            }

            .live-preview-note {
              margin-inline-start: 0;
            }
          }


          /* ===== Simplified application flow ===== */
          .editor-toolbar.is-simple .toolbar-actions {
            display: none;
          }

          .editor-toolbar.is-simple {
            min-height: 56px;
          }

          .editor-shell.no-building-mode,
          .editor-shell.floor-setup-mode,
          .editor-shell.overview-mode {
            grid-template-columns: 280px minmax(0, 1fr);
          }

          .editor-shell.no-building-mode .inspector-panel,
          .editor-shell.floor-setup-mode .inspector-panel,
          .editor-shell.overview-mode .inspector-panel,
          .editor-shell.no-building-mode .resources-section,
          .editor-shell.floor-setup-mode .resources-section,
          .editor-shell.overview-mode .resources-section,
          .editor-shell.no-building-mode .panel-help,
          .editor-shell.floor-setup-mode .panel-help,
          .editor-shell.overview-mode .panel-help {
            display: none !important;
          }

          .editor-shell.no-building-mode .workspace,
          .editor-shell.floor-setup-mode .workspace,
          .editor-shell.overview-mode .workspace {
            grid-column: 2;
          }

          .simple-building-empty,
          .floor-setup-screen {
            flex: 1;
            min-height: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 28px;
          }

          .simple-building-empty {
            flex-direction: column;
            gap: 8px;
            text-align: center;
          }

          .simple-building-empty__icon {
            width: 78px;
            height: 78px;
            display: grid;
            place-items: center;
            margin-bottom: 4px;
            border: 1px solid var(--vm-border);
            border-radius: 24px;
            background: var(--vm-surface-2);
            color: var(--accent);
            font-size: 1.7rem;
            box-shadow: var(--vm-shadow-soft);
          }

          .simple-building-empty strong {
            color: var(--vm-text);
            font-size: 0.9rem;
          }

          .simple-building-empty p {
            max-width: 380px;
            margin: 0;
            color: var(--vm-text-3);
            font-size: 0.7rem;
            line-height: 1.75;
          }

          .floor-setup-card {
            width: min(100%, 520px);
            padding: 28px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 9px;
            border: 1px solid var(--vm-border);
            border-radius: 20px;
            background:
              linear-gradient(
                145deg,
                color-mix(in srgb, var(--vm-surface) 96%, rgba(var(--accent-rgb), 0.035)),
                var(--vm-surface)
              );
            box-shadow: 0 28px 70px rgba(15, 23, 42, 0.12);
            text-align: center;
          }

          .floor-setup-card__icon {
            width: 62px;
            height: 62px;
            display: grid;
            place-items: center;
            margin-bottom: 4px;
            border: 1px solid rgba(var(--accent-rgb), 0.2);
            border-radius: 18px;
            background: rgba(var(--accent-rgb), 0.09);
            font-size: 1.45rem;
          }

          .floor-setup-card > span {
            color: var(--vm-text-3);
            font-size: 0.58rem;
            font-weight: 750;
          }

          .floor-setup-card h2 {
            margin: 0;
            color: var(--vm-text);
            font-size: 1.15rem;
          }

          .floor-setup-card p {
            max-width: 400px;
            margin: 0;
            color: var(--vm-text-3);
            font-size: 0.68rem;
            line-height: 1.75;
          }

          .floor-count-control {
            margin-top: 8px;
            display: grid;
            grid-template-columns: 44px 118px 44px;
            align-items: center;
            gap: 7px;
          }

          .floor-count-control > button {
            width: 44px;
            height: 44px;
            display: grid;
            place-items: center;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface-2);
            color: var(--vm-text);
            font: inherit;
            font-size: 1.1rem;
            cursor: pointer;
          }

          .floor-count-control > button:hover {
            border-color: rgba(var(--accent-rgb), 0.32);
            background: rgba(var(--accent-rgb), 0.06);
          }

          .floor-count-control > div {
            height: 58px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            border: 1px solid rgba(var(--accent-rgb), 0.2);
            border-radius: 13px;
            background: rgba(var(--accent-rgb), 0.07);
          }

          .floor-count-control strong {
            color: var(--accent);
            font-size: 1.2rem;
          }

          .floor-count-control span {
            color: var(--vm-text-3);
            font-size: 0.62rem;
          }

          .floor-setup-preview {
            width: 100%;
            min-height: 110px;
            margin-top: 8px;
            padding: 10px;
            box-sizing: border-box;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 130px minmax(0, 1fr);
            align-items: center;
            gap: 10px;
            border: 1px solid var(--vm-border);
            border-radius: 12px;
            background: var(--vm-surface-2);
          }

          .floor-setup-preview > span,
          .floor-setup-preview > small {
            color: var(--vm-text-3);
            font-size: 0.58rem;
          }

          .floor-setup-preview > div {
            position: relative;
            width: 120px;
            height: 78px;
            margin: 0 auto;
          }

          .floor-setup-preview i {
            position: absolute;
            left: 10px;
            width: 100px;
            height: 26px;
            display: block;
            border: 1px solid rgba(var(--accent-rgb), 0.28);
            border-radius: 5px;
            background: color-mix(in srgb, var(--accent) 11%, var(--vm-surface));
            box-shadow: 0 5px 12px rgba(15,23,42,0.06);
          }

          .floor-setup-submit {
            min-width: 190px;
            height: 43px;
            margin-top: 6px;
            padding: 0 18px;
            border: 0;
            border-radius: 10px;
            background: var(--accent);
            color: #fff;
            font: inherit;
            font-size: 0.72rem;
            font-weight: 800;
            cursor: pointer;
            box-shadow: 0 8px 20px rgba(var(--accent-rgb), 0.22);
          }

          /* ===== Building overview ===== */
          .building-overview {
            flex: 1;
            min-height: 0;
            padding: 8px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            overflow: hidden;
          }

          .building-overview__header {
            min-height: 76px;
            padding: 12px 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            border: 1px solid var(--vm-border);
            border-radius: 13px;
            background: var(--vm-surface-2);
          }

          .building-overview__header span {
            color: var(--vm-text-3);
            font-size: 0.56rem;
          }

          .building-overview__header h2 {
            margin: 2px 0 0;
            color: var(--vm-text);
            font-size: 1rem;
          }

          .building-overview__header p {
            margin: 4px 0 0;
            color: var(--vm-text-3);
            font-size: 0.62rem;
          }

          .building-overview__header button {
            height: 38px;
            padding: 0 12px;
            border: 1px solid rgba(var(--accent-rgb), 0.22);
            border-radius: 9px;
            background: rgba(var(--accent-rgb), 0.08);
            color: var(--accent);
            font: inherit;
            font-size: 0.63rem;
            font-weight: 750;
            cursor: pointer;
          }

          .building-overview__body {
            flex: 1;
            min-height: 0;
            display: grid;
            grid-template-columns: minmax(300px, 0.9fr) minmax(360px, 1.25fr);
            gap: 12px;
          }

          .building-stack-card,
          .floor-overview-list {
            min-height: 0;
            border: 1px solid var(--vm-border);
            border-radius: 14px;
            background: var(--vm-surface-2);
          }

          .building-stack-card {
            padding: 14px;
            display: flex;
            flex-direction: column;
          }

          .building-stack-card__title span,
          .building-stack-card__title strong {
            display: block;
          }

          .building-stack-card__title span {
            color: var(--vm-text-3);
            font-size: 0.53rem;
          }

          .building-stack-card__title strong {
            margin-top: 2px;
            color: var(--vm-text);
            font-size: 0.72rem;
          }

          .clean-building-stack {
            flex: 1;
            min-height: 220px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            perspective: 900px;
          }

          .clean-building-floor {
            width: min(82%, 390px);
            min-height: 54px;
            margin-top: -10px;
            padding: 8px 12px;
            display: flex;
            align-items: center;
            gap: 9px;
            border: 1px solid rgba(var(--accent-rgb), 0.28);
            border-radius: 8px;
            background:
              linear-gradient(
                145deg,
                color-mix(in srgb, var(--accent) 10%, var(--vm-surface)),
                var(--vm-surface)
              );
            color: var(--vm-text);
            font: inherit;
            cursor: pointer;
            box-shadow: 0 9px 18px rgba(15,23,42,0.08);
          }

          .clean-building-floor:hover {
            border-color: rgba(var(--accent-rgb), 0.5);
            background: color-mix(in srgb, var(--accent) 14%, var(--vm-surface));
          }

          .clean-building-floor > span {
            width: 28px;
            height: 28px;
            display: grid;
            place-items: center;
            border-radius: 7px;
            background: var(--accent);
            color: #fff;
            font-size: 0.58rem;
            font-weight: 800;
          }

          .clean-building-floor > strong {
            font-size: 0.64rem;
          }

          .building-stack-card__hint {
            padding-top: 8px;
            border-top: 1px solid var(--vm-border);
            color: var(--vm-text-3);
            font-size: 0.55rem;
            text-align: center;
          }

          .floor-overview-list {
            padding: 9px;
            display: flex;
            flex-direction: column;
            gap: 7px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .floor-overview-card {
            min-height: 68px;
            padding: 8px;
            display: grid;
            grid-template-columns: 40px minmax(0, 1fr) auto;
            align-items: center;
            gap: 10px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: var(--vm-surface);
          }

          .floor-overview-card__level {
            width: 40px;
            height: 40px;
            display: grid;
            place-items: center;
            border-radius: 10px;
            background: rgba(var(--accent-rgb), 0.09);
            color: var(--accent);
            font-size: 0.68rem;
            font-weight: 800;
          }

          .floor-overview-card__copy span,
          .floor-overview-card__copy strong,
          .floor-overview-card__copy small {
            display: block;
          }

          .floor-overview-card__copy span {
            color: var(--vm-text-3);
            font-size: 0.5rem;
          }

          .floor-overview-card__copy strong {
            margin-top: 1px;
            color: var(--vm-text);
            font-size: 0.7rem;
          }

          .floor-overview-card__copy small {
            margin-top: 3px;
            color: var(--vm-text-3);
            font-size: 0.53rem;
          }

          .floor-overview-card > button {
            height: 34px;
            padding: 0 10px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.57rem;
            font-weight: 700;
            cursor: pointer;
          }

          .workspace-modebar {
            min-height: 40px;
            display: flex;
            align-items: center;
            gap: 9px;
          }

          .workspace-modebar__overview {
            height: 34px;
            padding: 0 10px;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.58rem;
            font-weight: 750;
            cursor: pointer;
          }

          .workspace-modebar__separator {
            width: 1px;
            height: 24px;
            background: var(--vm-border);
          }

          .workspace-modebar__current small,
          .workspace-modebar__current strong {
            display: block;
          }

          .workspace-modebar__current small {
            color: var(--vm-text-3);
            font-size: 0.48rem;
          }

          .workspace-modebar__current strong {
            margin-top: 1px;
            color: var(--vm-text);
            font-size: 0.62rem;
          }



          /* ===== Building overview: real 2D + 3D modes ===== */
          .building-overview__header-actions {
            display: flex;
            align-items: center;
            gap: 8px;
            flex: 0 0 auto;
          }

          .overview-view-switch {
            height: 38px;
            padding: 3px;
            display: inline-flex;
            align-items: center;
            gap: 3px;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-surface);
          }

          .overview-view-switch button {
            min-width: 46px;
            height: 30px;
            padding: 0 10px;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: var(--vm-text-3);
            font: inherit;
            font-size: 0.61rem;
            font-weight: 800;
            cursor: pointer;
          }

          .overview-view-switch button.is-active {
            background: var(--accent);
            color: #fff;
            box-shadow: 0 3px 9px rgba(var(--accent-rgb), 0.2);
          }

          .overview-add-floor {
            height: 38px !important;
          }

          .building-overview-2d-grid {
            flex: 1;
            min-height: 0;
            padding: 14px 2px 8px;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            align-content: start;
            gap: 10px;
            overflow-y: auto;
            scrollbar-width: thin;
          }

          .overview-floor-2d-card {
            min-width: 0;
            padding: 8px;
            display: flex;
            flex-direction: column;
            gap: 7px;
            border: 1px solid var(--vm-border);
            border-radius: 11px;
            background: var(--vm-surface);
            color: var(--vm-text);
            font: inherit;
            text-align: right;
            cursor: pointer;
            transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
          }

          .overview-floor-2d-card:hover {
            transform: translateY(-1px);
            border-color: rgba(var(--accent-rgb), 0.3);
            box-shadow: 0 8px 22px rgba(15,23,42,0.07);
          }

          .overview-floor-2d-card__head {
            display: flex;
            align-items: center;
            gap: 7px;
          }

          .overview-floor-2d-card__head > span {
            width: 26px;
            height: 26px;
            display: grid;
            place-items: center;
            border-radius: 7px;
            background: rgba(var(--accent-rgb), 0.09);
            color: var(--accent);
            font-size: 0.54rem;
            font-weight: 800;
          }

          .overview-floor-2d-card__head strong {
            min-width: 0;
            overflow: hidden;
            font-size: 0.62rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .overview-floor-plan {
            position: relative;
            width: 100%;
            height: 100%;
            min-height: 180px;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 9px;
            background: var(--vm-bg);
          }

          .overview-floor-plan.is-compact {
            min-height: 130px;
          }

          .overview-floor-plan__grid {
            position: absolute;
            inset: 0;
            background:
              linear-gradient(rgba(100,116,139,0.06) 1px, transparent 1px),
              linear-gradient(90deg, rgba(100,116,139,0.06) 1px, transparent 1px);
            background-size: 16px 16px;
            pointer-events: none;
          }

          .overview-plan-room,
          .overview-plan-section,
          .overview-plan-wall,
          .overview-plan-camera {
            position: absolute;
            box-sizing: border-box;
          }

          .overview-plan-room {
            min-width: 3px;
            min-height: 3px;
            border: 1px solid rgba(var(--accent-rgb), 0.5);
            background: rgba(var(--accent-rgb), 0.075);
          }

          .overview-plan-section {
            min-width: 4px;
            min-height: 4px;
            border: 1px solid rgba(139,92,246,0.58);
            border-radius: 3px;
            background: rgba(139,92,246,0.13);
          }

          .overview-plan-room small,
          .overview-plan-section small {
            position: absolute;
            inset: 50% auto auto 50%;
            max-width: 90%;
            overflow: hidden;
            color: var(--vm-text-2);
            font-size: 0.42rem;
            text-overflow: ellipsis;
            white-space: nowrap;
            transform: translate(-50%, -50%);
          }

          .overview-plan-wall {
            height: 2px;
            border-radius: 2px;
            background: var(--vm-text-2);
            transform-origin: 0 50%;
            opacity: 0.65;
          }

          .overview-plan-camera {
            width: 8px;
            height: 8px;
            border: 2px solid rgba(255,255,255,0.85);
            border-radius: 50%;
            background: #ef4444;
            box-shadow: 0 2px 5px rgba(239,68,68,0.25);
            transform-origin: 50% 50%;
          }

          .overview-plan-camera i {
            position: absolute;
            top: 50%;
            left: 6px;
            width: 9px;
            height: 2px;
            border-radius: 1px;
            background: #ef4444;
            transform: translateY(-50%);
          }

          .overview-floor-plan__empty {
            position: absolute;
            inset: 50% auto auto 50%;
            color: var(--vm-text-3);
            font-size: 0.52rem;
            white-space: nowrap;
            transform: translate(-50%, -50%);
          }

          .building-overview-3d-scene {
            position: relative;
            flex: 1;
            min-height: 290px;
            margin-top: 8px;
            overflow: hidden;
            border: 1px solid var(--vm-border);
            border-radius: 12px;
            background:
              radial-gradient(circle at 50% 28%, rgba(var(--accent-rgb), 0.09), transparent 45%),
              linear-gradient(180deg, color-mix(in srgb, var(--vm-bg) 60%, #111827 40%), var(--vm-bg));
            perspective: 1200px;
          }

          .overview-building-3d-world {
            position: absolute;
            top: 54%;
            left: 50%;
            width: min(74%, 520px);
            aspect-ratio: 1.55;
            transform: translate(-50%, -50%) rotateX(61deg) rotateZ(-34deg);
            transform-style: preserve-3d;
          }

          .overview-building-3d-floor {
            position: absolute;
            inset: 0;
            padding: 0;
            overflow: visible;
            border: 2px solid rgba(var(--accent-rgb), 0.36);
            border-radius: 8px;
            background: color-mix(in srgb, var(--vm-surface) 88%, transparent);
            color: inherit;
            font: inherit;
            cursor: pointer;
            transform-style: preserve-3d;
            box-shadow: 0 18px 34px rgba(0,0,0,0.13);
            transition: border-color 0.15s ease, filter 0.15s ease;
          }

          .overview-building-3d-floor:hover {
            border-color: var(--accent);
            filter: brightness(1.08);
          }

          .overview-building-3d-floor .overview-floor-plan {
            width: 100%;
            height: 100%;
            min-height: 0;
            border: 0;
            border-radius: 6px;
            background: rgba(15,23,42,0.12);
          }

          .overview-building-3d-floor__label {
            position: absolute;
            top: 7px;
            right: 7px;
            padding: 3px 6px;
            border: 1px solid rgba(148,163,184,0.18);
            border-radius: 5px;
            background: rgba(15,23,42,0.78);
            color: #e2e8f0;
            font-size: 0.48rem;
            font-weight: 750;
            transform: translateZ(8px);
          }

          .overview-building-3d-floor__enter {
            position: absolute;
            left: 50%;
            bottom: 12px;
            z-index: 12;
            min-height: 28px;
            padding: 0 9px;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            border: 1px solid rgba(var(--accent-rgb), 0.32);
            border-radius: 8px;
            background: rgba(15, 23, 42, 0.84);
            color: #f8fafc;
            font-size: 0.5rem;
            font-weight: 750;
            opacity: 0;
            transform: translateX(-50%) translateZ(12px) translateY(4px);
            transition: opacity 0.14s ease, transform 0.14s ease;
            pointer-events: none;
            white-space: nowrap;
          }

          .overview-building-3d-floor__enter b {
            color: var(--accent);
            font-size: 0.65rem;
          }

          .overview-building-3d-floor:hover .overview-building-3d-floor__enter,
          .overview-building-3d-floor:focus-visible .overview-building-3d-floor__enter {
            opacity: 1;
            transform: translateX(-50%) translateZ(12px) translateY(0);
          }

          .overview-building-3d-floor:focus-visible {
            outline: 3px solid rgba(var(--accent-rgb), 0.28);
            outline-offset: 3px;
          }

          .overview-building-3d-caption {
            position: absolute;
            right: 12px;
            bottom: 12px;
            padding: 7px 9px;
            display: flex;
            flex-direction: column;
            gap: 2px;
            border: 1px solid rgba(148,163,184,0.14);
            border-radius: 8px;
            background: rgba(15,23,42,0.72);
            backdrop-filter: blur(12px);
          }

          .overview-building-3d-caption strong {
            color: #f8fafc;
            font-size: 0.57rem;
          }

          .overview-building-3d-caption span {
            color: #94a3b8;
            font-size: 0.46rem;
          }
          @media (max-width: 980px) {
            .editor-shell.no-building-mode,
            .editor-shell.floor-setup-mode,
            .editor-shell.overview-mode {
              grid-template-columns: 1fr;
            }

            .editor-shell.no-building-mode .workspace,
            .editor-shell.floor-setup-mode .workspace,
            .editor-shell.overview-mode .workspace {
              grid-column: 1;
            }

            .building-overview__body {
              grid-template-columns: 1fr;
              overflow-y: auto;
            }
          }


          /* ===== Floor deletion ===== */
          .floor-row {
            padding: 3px;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 30px;
            align-items: center;
            gap: 4px;
          }

          .floor-row__main {
            min-width: 0;
            min-height: 36px;
            padding: 3px;
            display: grid;
            grid-template-columns: 28px minmax(0, 1fr) 16px;
            align-items: center;
            gap: 7px;
            border: 0;
            background: transparent;
            color: inherit;
            font: inherit;
            text-align: right;
            cursor: pointer;
          }

          .floor-row__delete {
            width: 28px;
            height: 28px;
            padding: 0;
            display: grid;
            place-items: center;
            border: 1px solid transparent;
            border-radius: 7px;
            background: transparent;
            color: var(--vm-text-3);
            font: inherit;
            font-size: 0.9rem;
            cursor: pointer;
            opacity: 0.65;
          }

          .floor-row__delete:hover:not(:disabled) {
            border-color: rgba(239, 68, 68, 0.18);
            background: rgba(239, 68, 68, 0.08);
            color: #ef4444;
            opacity: 1;
          }

          .floor-row__delete:disabled {
            opacity: 0.22;
            cursor: not-allowed;
          }

          .floor-overview-card__actions {
            display: flex;
            align-items: center;
            gap: 5px;
          }

          .floor-overview-card__actions > button {
            height: 34px;
            padding: 0 9px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.55rem;
            font-weight: 700;
            cursor: pointer;
          }

          .floor-overview-card__actions > button:first-child:hover {
            border-color: rgba(var(--accent-rgb), 0.28);
            color: var(--accent);
          }

          .floor-overview-card__actions > button.is-delete {
            border-color: rgba(239, 68, 68, 0.14);
            background: rgba(239, 68, 68, 0.045);
            color: #ef4444;
          }

          .floor-overview-card__actions > button.is-delete:hover:not(:disabled) {
            border-color: rgba(239, 68, 68, 0.3);
            background: rgba(239, 68, 68, 0.09);
          }

          .floor-overview-card__actions > button:disabled {
            opacity: 0.35;
            cursor: not-allowed;
          }

          /* The building is context, not another drawable rectangle.
             Its large canvas outline has intentionally been removed. */




          /* ===== Bulk floor selection + interactive overview 3D ===== */
          .floor-bulk-actions {
            position: sticky;
            top: 0;
            z-index: 8;
            min-height: 46px;
            padding: 6px 7px;
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid var(--vm-border);
            border-radius: 10px;
            background: color-mix(in srgb, var(--vm-surface-2) 94%, transparent);
            backdrop-filter: blur(14px);
          }

          .floor-bulk-select-all {
            min-height: 32px;
            padding: 0 8px;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface);
            color: var(--vm-text-2);
            font-size: 0.56rem;
            font-weight: 700;
            cursor: pointer;
          }

          .floor-bulk-select-all input,
          .floor-overview-card__select input {
            width: 14px;
            height: 14px;
            margin: 0;
            accent-color: var(--accent);
            cursor: pointer;
          }

          .floor-bulk-count {
            color: var(--vm-text-3);
            font-size: 0.54rem;
            white-space: nowrap;
          }

          .floor-bulk-delete {
            height: 32px;
            margin-inline-start: auto;
            padding: 0 10px;
            border: 1px solid rgba(239, 68, 68, 0.2);
            border-radius: 8px;
            background: rgba(239, 68, 68, 0.07);
            color: #ef4444;
            font: inherit;
            font-size: 0.55rem;
            font-weight: 750;
            cursor: pointer;
          }

          .floor-bulk-delete:hover:not(:disabled) {
            border-color: rgba(239, 68, 68, 0.38);
            background: rgba(239, 68, 68, 0.12);
          }

          .floor-bulk-delete:disabled {
            opacity: 0.35;
            cursor: not-allowed;
          }

          .floor-overview-card {
            grid-template-columns: 26px 40px minmax(0, 1fr) auto;
            transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
          }

          .floor-overview-card.is-selected {
            border-color: rgba(var(--accent-rgb), 0.38);
            background: rgba(var(--accent-rgb), 0.055);
            box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), 0.035);
          }

          .floor-overview-card__select {
            width: 26px;
            height: 36px;
            display: grid;
            place-items: center;
            cursor: pointer;
          }

          .building-overview-3d-scene {
            min-height: 360px;
            cursor: grab;
            touch-action: none;
          }

          .building-overview-3d-scene.is-orbiting {
            cursor: grabbing;
          }

          .overview-building-3d-world {
            transform-style: preserve-3d;
            transform-origin: 50% 50%;
            will-change: transform;
          }

          .overview-building-3d-floor {
            user-select: none;
          }

          .overview-3d-controls {
            position: absolute;
            top: 12px;
            left: 12px;
            z-index: 40;
            min-height: 36px;
            padding: 4px;
            display: flex;
            align-items: center;
            gap: 3px;
            border: 1px solid rgba(148, 163, 184, 0.16);
            border-radius: 10px;
            background: rgba(15, 23, 42, 0.78);
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
            backdrop-filter: blur(14px);
          }

          .overview-3d-controls button {
            height: 28px;
            min-width: 28px;
            padding: 0 7px;
            border: 1px solid rgba(148, 163, 184, 0.12);
            border-radius: 7px;
            background: rgba(255, 255, 255, 0.05);
            color: #e2e8f0;
            font: inherit;
            font-size: 0.65rem;
            font-weight: 750;
            cursor: pointer;
          }

          .overview-3d-controls button:hover {
            background: rgba(255, 255, 255, 0.1);
          }

          .overview-3d-controls > span {
            min-width: 42px;
            color: #cbd5e1;
            font-size: 0.53rem;
            font-weight: 700;
            text-align: center;
          }

          .overview-3d-controls button.is-reset {
            min-width: 76px;
            margin-inline-start: 3px;
            color: #cbd5e1;
            font-size: 0.52rem;
          }

          @media (max-width: 720px) {
            .floor-bulk-actions {
              align-items: stretch;
              flex-wrap: wrap;
            }

            .floor-bulk-delete {
              width: 100%;
              margin-inline-start: 0;
            }

            .floor-overview-card {
              grid-template-columns: 24px 36px minmax(0, 1fr);
            }

            .floor-overview-card__actions {
              grid-column: 2 / -1;
              justify-content: flex-end;
            }

            .overview-3d-controls {
              top: 8px;
              left: 8px;
            }
          }


          /* ===== Windows-like marquee / multi selection ===== */
          .selection-marquee {
            position: absolute;
            z-index: 80;
            box-sizing: border-box;
            border: 1px solid rgba(var(--accent-rgb), 0.9);
            border-radius: 3px;
            background: rgba(var(--accent-rgb), 0.13);
            box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12);
            pointer-events: none;
          }

          .multi-selection-hud {
            position: absolute;
            top: 36px;
            left: 50%;
            z-index: 82;
            min-width: 360px;
            min-height: 48px;
            padding: 7px 8px 7px 10px;
            display: grid;
            grid-template-columns: 34px minmax(0, 1fr) auto;
            align-items: center;
            gap: 9px;
            border: 1px solid color-mix(in srgb, var(--accent) 26%, var(--vm-border));
            border-radius: 13px;
            background: color-mix(in srgb, var(--vm-surface) 93%, transparent);
            box-shadow: 0 16px 38px rgba(15,23,42,0.15);
            backdrop-filter: blur(20px) saturate(140%);
            transform: translateX(-50%);
          }

          .multi-selection-hud__count {
            width: 32px;
            height: 32px;
            display: grid;
            place-items: center;
            border-radius: 9px;
            background: var(--accent);
            color: #fff;
            font-size: 0.66rem;
            font-weight: 850;
            box-shadow: 0 5px 12px rgba(var(--accent-rgb),0.22);
          }

          .multi-selection-hud > div {
            min-width: 0;
          }

          .multi-selection-hud strong,
          .multi-selection-hud small {
            display: block;
          }

          .multi-selection-hud strong {
            color: var(--vm-text);
            font-size: 0.64rem;
          }

          .multi-selection-hud small {
            margin-top: 2px;
            color: var(--vm-text-3);
            font-size: 0.5rem;
          }

          .multi-selection-hud button {
            height: 31px;
            padding: 0 9px;
            border: 1px solid var(--vm-border);
            border-radius: 8px;
            background: var(--vm-surface-2);
            color: var(--vm-text-2);
            font: inherit;
            font-size: 0.55rem;
            font-weight: 700;
            cursor: pointer;
          }

          .multi-selection-hud button:hover {
            border-color: rgba(var(--accent-rgb),0.3);
            color: var(--accent);
          }

          .map-section.is-selected,
          .map-camera.is-selected,
          .floor-room.is-selected,
          .floor-line.is-selected {
            outline-offset: 3px;
          }

          .map-section.is-selected,
          .floor-room.is-selected {
            outline: 1px solid rgba(var(--accent-rgb),0.72);
          }

          .map-camera.is-selected {
            outline: 1px solid rgba(239,68,68,0.7);
            border-radius: 50%;
          }

          @media (max-width: 720px) {
            .multi-selection-hud {
              min-width: 0;
              width: calc(100% - 28px);
            }

            .multi-selection-hud small {
              display: none;
            }
          }
`}</style>
  );
}
