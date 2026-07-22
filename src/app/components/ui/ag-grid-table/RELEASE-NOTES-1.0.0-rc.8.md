# Release notes — 1.0.0-rc.8

`1.0.0-rc.8` is a stability release focused on non-jumpy grid layout, responsive behavior on smaller monitors, and clearer custom Pivot controls.

## Highlights

- Removed aggressive automatic content auto-sizing that made the main grid and custom Pivot look like they were constantly refreshing.
- Column layout is now stable by default: automatic runs only fill empty horizontal space; full content/header auto-size is reserved for explicit user commands.
- Added safer responsive scaling for smaller monitors so toolbar chrome becomes smaller while the grid keeps priority.
- Improved header/body alignment by avoiding repeated column measurement during render-heavy grid events.
- Added smarter header-length-based `minWidth` defaults so headers are less likely to collapse while columns still fill available table width.
- Improved custom Pivot button contrast using theme-aware surface/accent tokens.
- Localized the header menu column chooser action as `انتخاب ستون‌ها`.

## Known limitations

AG Grid Enterprise features still require a valid AG Grid Enterprise license key to remove license console warnings and watermarks.

## Promotion criteria

Run `npm run typecheck`, `npm run build`, and validate Users/Cameras pages plus custom Pivot on both high-resolution and smaller monitors.
