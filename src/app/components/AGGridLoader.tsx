// components/AGGridLoader.tsx
"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

interface AGGridLoaderProps {
  onLoad?: () => void;
}

export default function AGGridLoader({ onLoad }: AGGridLoaderProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {/* Load AG Grid CSS */}
      <link rel="stylesheet" href="/styles/ag-grid/ag-grid.css" />
      <link rel="stylesheet" href="/styles/ag-grid/ag-theme-alpine.css" />

      {/* Load AG Grid scripts */}
      <Script
        src="/ag-grid/ag-grid-community.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log("AG Grid Community loaded");
        }}
      />
      <Script
        src="/ag-grid/ag-grid-enterprise.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log("AG Grid Enterprise loaded");
          setLoaded(true);
          onLoad?.();
        }}
      />
    </>
  );
}
