# Frontend FFmpeg runtime

The detection-log video compatibility route uses a local FFmpeg executable only when a browser cannot play the backend's original `mp4v` video codec.

Run:

```bash
npm run setup:ffmpeg
```

The installer does **not** use `api.github.com`. It tries, in order:

1. `FRONTEND_FFMPEG_PATH` or `FFMPEG_PATH`.
2. `ffmpeg` already available from the operating-system `PATH`.
3. An existing project-local binary at `vendor/ffmpeg/<platform>-<arch>/ffmpeg[.exe]`.
4. A local file supplied through `FRONTEND_FFMPEG_LOCAL_FILE` or placed in `vendor/ffmpeg/downloads/`.
5. Several pinned CDN mirrors.
6. The pinned direct `eugeneware/ffmpeg-static` release asset as the last online fallback.

Runtime resolution order remains:

1. `FRONTEND_FFMPEG_PATH`
2. `FFMPEG_PATH`
3. `vendor/ffmpeg/<platform>-<arch>/ffmpeg[.exe]`
4. `ffmpeg` from the operating-system `PATH`

## Completely offline Windows installation

Copy a valid 64-bit `ffmpeg.exe` to:

```text
vendor/ffmpeg/win32-x64/ffmpeg.exe
```

Then run `npm run setup:ffmpeg` again. The installer verifies the executable by running `ffmpeg -version` and performs no download when the local file is valid.

For a different local location, set `FRONTEND_FFMPEG_LOCAL_FILE` to the binary or a `.gz` file before running the setup command.
