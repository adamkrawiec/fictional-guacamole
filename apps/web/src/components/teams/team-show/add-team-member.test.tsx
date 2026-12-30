import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../api/client";
import { addTeamMember } from "../../../api/teams";
import { lastProps } from "../../../test/props";
import { AddTeamMember } from "./add-team-member";
import { AddTeamMemberForm } from "./add-team-member-form";

vi.mock("../../../api/teams", () => ({ addTeamMember: vi.fn() }));
vi.mock("./add-team-member-form", () => ({ AddTeamMemberForm: vi.fn(() => null) }));

const onAdded = vi.fn();

function setup() {
  render(<AddTeamMember teamId={7} memberIds={["u1"]} onAdded={onAdded} />);
}

const pick = (userId: string | null) => act(() => lastProps(AddTeamMemberForm).onChange(userId));
const clickAdd = () =>
  act(async () => {
    lastProps(AddTeamMemberForm).onAdd();
  });

beforeEach(() => {
  vi.mocked(addTeamMember).mockReset();
});

describe("AddTeamMember", () => {
  it("starts with no user picked, excluding the current members", () => {
    setup();

    expect(lastProps(AddTeamMemberForm)).toMatchObject({
      userId: null,
      excludeIds: ["u1"],
      adding: false,
      error: null,
    });
  });

  it("marks the form as adding while the API answers", async () => {
    vi.mocked(addTeamMember).mockReturnValue(new Promise(() => {}));
    setup();
    pick("u2");

    await clickAdd();

    expect(addTeamMember).toHaveBeenCalledExactlyOnceWith(7, "u2");
    expect(lastProps(AddTeamMemberForm).adding).toBe(true);
  });

  it("clears the picked user and reports the add once it succeeds", async () => {
    vi.mocked(addTeamMember).mockResolvedValue({ id: "u2", name: "Alan" });
    setup();
    pick("u2");

    await clickAdd();

    expect(onAdded).toHaveBeenCalledOnce();
    expect(lastProps(AddTeamMemberForm)).toMatchObject({ userId: null, adding: false });
  });

  it.each([
    [new ApiError(409, "User is already a member of this team"), "Already a member"],
    [new ApiError(400, "User not found"), "Could not add the member. Please try again."],
    [new TypeError("Failed to fetch"), "Could not add the member. Please try again."],
  ])("shows an error and keeps the picked user when adding fails (%s)", async (err, message) => {
    vi.mocked(addTeamMember).mockRejectedValue(err);
    setup();
    pick("u2");

    await clickAdd();

    expect(lastProps(AddTeamMemberForm)).toMatchObject({ userId: "u2", error: message });
    expect(onAdded).not.toHaveBeenCalled();
  });

  it("clears the error when a retry succeeds", async () => {
    vi.mocked(addTeamMember).mockRejectedValueOnce(new ApiError(500)).mockResolvedValueOnce({
      id: "u2",
      name: "Alan",
    });
    setup();
    pick("u2");
    await clickAdd();

    await clickAdd();

    expect(lastProps(AddTeamMemberForm).error).toBeNull();
    expect(onAdded).toHaveBeenCalledOnce();
  });

  it("clears the error when another user is picked", async () => {
    vi.mocked(addTeamMember).mockRejectedValue(new ApiError(409));
    setup();
    pick("u2");
    await clickAdd();

    pick("u3");

    expect(lastProps(AddTeamMemberForm)).toMatchObject({ userId: "u3", error: null });
  });
});
