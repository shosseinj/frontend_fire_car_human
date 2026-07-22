import { describe, expect, it } from "vitest";
import {
  extractLogPersonIdentity,
  matchLogPersonToPersonnel,
  resolvePersonSelection,
} from "./logPersonSelection";

const personnel = [
  { id: 11, national_code: "0012345678" },
  { id: 22, national_code: "0098765432" },
  { id: 33, national_code: "1234567890" },
];

describe("log person selection", () => {
  it("prioritizes a stable personnel id", () => {
    expect(matchLogPersonToPersonnel({ personnel_id: 22, person: "0012345678" }, personnel)).toBe(22);
  });

  it("matches a national code without treating it as a database id", () => {
    expect(matchLogPersonToPersonnel({ person: "0012345678" }, personnel)).toBe(11);
    expect(matchLogPersonToPersonnel({ person: "22" }, personnel)).toBe(0);
  });

  it("supports nested person and personnel objects", () => {
    expect(matchLogPersonToPersonnel({ person: { id: 33 } }, personnel)).toBe(33);
    expect(
      matchLogPersonToPersonnel({ personnel: { national_code: "0098765432" } }, personnel),
    ).toBe(22);
  });

  it("normalizes Persian digits in person codes", () => {
    expect(matchLogPersonToPersonnel({ person: "۰۰۱۲۳۴۵۶۷۸" }, personnel)).toBe(11);
  });

  it.each([null, undefined, "", "Unknown", "unknown-4", "ناشناس", "فرد ناشناس"])(
    "keeps unknown identities empty: %s",
    (person) => {
      expect(matchLogPersonToPersonnel({ person }, personnel)).toBe(0);
      expect(extractLogPersonIdentity({ person })).toBeNull();
    },
  );

  it("resolves a selection after asynchronous personnel loading", () => {
    const log = { person: "0098765432" };
    expect(matchLogPersonToPersonnel(log, [])).toBe(0);
    expect(matchLogPersonToPersonnel(log, personnel)).toBe(22);
  });

  it("does not overwrite a manual selection when options change later", () => {
    expect(
      resolvePersonSelection({
        log: { person: "0012345678" },
        personnelList: personnel,
        currentSelection: 33,
        userChangedSelection: true,
      }),
    ).toBe(33);
  });

  it("does not match duplicate display names because matching uses id or code only", () => {
    const duplicateNames = [
      { id: 1, national_code: "1111111111", fname: "علی", lname: "رضایی" },
      { id: 2, national_code: "2222222222", fname: "علی", lname: "رضایی" },
    ];
    expect(matchLogPersonToPersonnel({ person: "2222222222", full_name: "علی رضایی" }, duplicateNames)).toBe(2);
  });
});
