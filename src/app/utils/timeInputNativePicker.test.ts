import { describe, expect, it, vi } from "vitest";
import {
  isTimePickerTriggerPointer,
  openNativeTimePickerFromIndicator,
} from "./nativeTimePicker";

describe("native time picker trigger", () => {
  it("recognizes only the visible right-side clock button area", () => {
    const rect = { left: 100, right: 300 };

    expect(isTimePickerTriggerPointer(299, rect)).toBe(true);
    expect(isTimePickerTriggerPointer(254, rect)).toBe(true);
    expect(isTimePickerTriggerPointer(253, rect)).toBe(false);
  });

  it("opens showPicker from a primary pointer action on the clock area", () => {
    const showPicker = vi.fn();
    const focus = vi.fn();
    const preventDefault = vi.fn();
    const input = {
      disabled: false,
      readOnly: false,
      showPicker,
      focus,
      getBoundingClientRect: () => ({ left: 100, right: 300 }),
    } as unknown as HTMLInputElement;

    openNativeTimePickerFromIndicator({
      button: 0,
      clientX: 290,
      currentTarget: input,
      preventDefault,
    } as never);

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(showPicker).toHaveBeenCalledOnce();
  });

  it("does not open from the editable text area or disabled fields", () => {
    const showPicker = vi.fn();
    const baseInput = {
      readOnly: false,
      showPicker,
      focus: vi.fn(),
      getBoundingClientRect: () => ({ left: 100, right: 300 }),
    };

    openNativeTimePickerFromIndicator({
      button: 0,
      clientX: 180,
      currentTarget: { ...baseInput, disabled: false },
      preventDefault: vi.fn(),
    } as never);

    openNativeTimePickerFromIndicator({
      button: 0,
      clientX: 290,
      currentTarget: { ...baseInput, disabled: true },
      preventDefault: vi.fn(),
    } as never);

    expect(showPicker).not.toHaveBeenCalled();
  });
});
