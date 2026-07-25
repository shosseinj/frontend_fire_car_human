import { describe, expect, it } from "vitest";

import {
  getPersonnelUploadedImageCount,
  PERSONNEL_APPEND_IMAGE_FIELD,
  PERSONNEL_CREATE_IMAGE_FIELD,
} from "./personnelMultipart";

describe("personnel multipart contract", () => {
  it("uses the backend field required by create-with-images", () => {
    expect(PERSONNEL_CREATE_IMAGE_FIELD).toBe("images");
  });

  it("uses the backend field required by existing-person uploads", () => {
    expect(PERSONNEL_APPEND_IMAGE_FIELD).toBe("files");
  });

  it("counts images in create and existing-person responses", () => {
    expect(getPersonnelUploadedImageCount({ images: [{}, {}] })).toBe(2);
    expect(getPersonnelUploadedImageCount({ total_success: 3 })).toBe(3);
    expect(
      getPersonnelUploadedImageCount({ personnel: { images: [{}] } }),
    ).toBe(1);
    expect(
      getPersonnelUploadedImageCount({
        results: [{ success: true }, { success: false }, { success: true }],
      }),
    ).toBe(2);
  });
});
