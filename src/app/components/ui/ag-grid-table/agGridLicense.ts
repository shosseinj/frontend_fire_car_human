import { LicenseManager } from 'ag-grid-enterprise';

let licenseConfigured = false;
let runtimeLicenseKeyPresent = false;

export function configureAGGridEnterpriseLicense() {
  if (licenseConfigured) return runtimeLicenseKeyPresent;

  const key = process.env.NEXT_PUBLIC_AG_GRID_LICENSE_KEY?.trim();
  runtimeLicenseKeyPresent = Boolean(key);
  if (key) {
    LicenseManager.setLicenseKey(key);
  }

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
