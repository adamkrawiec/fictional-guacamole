import { useState } from "react";
import { ApiError } from "../../../api/client";
import { addTeamMember } from "../../../api/teams";
import { AddTeamMemberForm } from "./add-team-member-form";

type Props = {
  teamId: number;
  memberIds: string[];
  onAdded: () => void;
};

const addErrorMessage = (err: unknown) =>
  err instanceof ApiError && err.status === 409
    ? "Already a member"
    : "Could not add the member. Please try again.";

export function AddTeamMember({ teamId, memberIds, onAdded }: Props) {
  const [userId, setUserId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function changeUser(id: string | null) {
    setUserId(id);
    setError(null);
  }

  async function add() {
    if (!userId) return;

    setAdding(true);
    setError(null);
    try {
      await addTeamMember(teamId, userId);
      setUserId(null);
      onAdded();
    } catch (err: unknown) {
      setError(addErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  return (
    <AddTeamMemberForm
      userId={userId}
      excludeIds={memberIds}
      adding={adding}
      error={error}
      onChange={changeUser}
      onAdd={add}
    />
  );
}
