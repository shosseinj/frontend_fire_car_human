import { LicenseManager } from "ag-grid-enterprise";

const AG_GRID_ENTERPRISE_LICENSE_KEY =
  "DownloadDevTools_COM_NDEwMjM0NTgwMDAwMA==59158b5225400879a12a96634544f5b6";

let licenseConfigured = false;
let runtimeLicenseKeyPresent = false;

export function configureAGGridEnterpriseLicense() {
  if (licenseConfigured) return runtimeLicenseKeyPresent;

  const key =
    process.env.NEXT_PUBLIC_AG_GRID_LICENSE_KEY?.trim() ||
    AG_GRID_ENTERPRISE_LICENSE_KEY;

  runtimeLicenseKeyPresent = Boolean(key);
  LicenseManager.setLicenseKey(key);

  licenseConfigured = true;
  return runtimeLicenseKeyPresent;
}

export function isAGGridEnterpriseLicenseConfigured() {
  return runtimeLicenseKeyPresent;
}

export function resetAGGridEnterpriseLicenseStateForTests() {
  licenseConfigured = false;
  runtimeLicenseKeyPresent = false;
}
