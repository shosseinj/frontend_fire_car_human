// src/types/window.d.ts
export {};

declare global {
  interface Window {
    agGrid: {
      createGrid: (
        element: HTMLElement,
        options: any,
      ) => {
        api?: any;
        columnApi?: any;
        setGridOption?: (option: string, value: any) => void;
        [key: string]: any;
      };
      LicenseManager?: {
        setLicenseKey: (key: string) => void;
      };
      GridApi?: any;
      ColumnApi?: any;
      // Add other AG Grid properties as needed
      [key: string]: any;
    };
  }
}
