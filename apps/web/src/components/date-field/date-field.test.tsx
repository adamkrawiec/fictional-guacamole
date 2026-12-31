import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DateField } from "./date-field";

const showPicker = vi.fn();

function renderField(onChange = vi.fn()) {
  render(
    <DateField
      name="deadline"
      label="Deadline"
      data-testid="date-input"
      value=""
      onChange={onChange}
    />,
  );
  return screen.getByTestId("date-input");
}

describe("DateField", () => {
  beforeEach(() => {
    HTMLInputElement.prototype.showPicker = showPicker;
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLInputElement.prototype, "showPicker");
  });

  it("opens the calendar when the field is clicked", async () => {
    const input = renderField();

    await userEvent.click(input);

    expect(showPicker).toHaveBeenCalledOnce();
  });

  it("opens the calendar when the label is clicked", async () => {
    const input = renderField();

    await userEvent.click(screen.getByTestId("date-field-label"));

    expect(showPicker).toHaveBeenCalledOnce();
    expect(input).toHaveFocus();
  });

  it("leaves the calendar closed when the field is reached with the keyboard", async () => {
    const input = renderField();

    await userEvent.tab();

    expect(input).toHaveFocus();
    expect(showPicker).not.toHaveBeenCalled();
  });

  it("reports the picked date", () => {
    const onChange = vi.fn();
    const input = renderField(onChange);

    fireEvent.change(input, { target: { value: "2026-12-24" } });

    expect(onChange).toHaveBeenCalledWith("2026-12-24");
  });

  it("can still be clicked in a browser that can't open the calendar from code", async () => {
    Reflect.deleteProperty(HTMLInputElement.prototype, "showPicker");
    const input = renderField();

    await userEvent.click(input);

    expect(input).toHaveFocus();
  });
});
