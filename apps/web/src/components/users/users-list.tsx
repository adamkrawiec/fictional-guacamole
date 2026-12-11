import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/client";
import type { UserDto } from "../../api/user-dto";
import { listUsers } from "../../api/users";
import avatarPlaceholder from "../../assets/avatar-placeholder.jpg";
import { ErrorAlert } from "../alert/error-alert";
import { DeleteUserButton } from "./delete-user-button";
import { EditUserLink } from "./edit-user-link";
import { UsersFilter } from "./users-filter";

type State =
  | { status: "loading" }
  | { status: "success"; users: UserDto[] }
  | { status: "error"; error: string };

type Query = { name: string };

export function UsersList() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [query, setQuery] = useState<Query>({ name: "" });
  // A failed delete, shown above the table (the list itself stays)
  const [actionError, setActionError] = useState<string | null>(null);

  function removeUser(id: string) {
    setActionError(null);
    setState((current) =>
      current.status === "success"
        ? { ...current, users: current.users.filter((user) => user.id !== id) }
        : current,
    );
  }

  useEffect(() => {
    // Cancels the request if the component unmounts (and on React StrictMode's dev double-run)
    const controller = new AbortController();

    // Same-origin request, so the browser sends the session cookie; the endpoint requires sign-in
    listUsers(query, controller.signal)
      .then((users) => setState({ status: "success", users }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setState({
          status: "error",
          error:
            err instanceof ApiError && err.status === 401
              ? "Sign in to see the list of users"
              : err instanceof Error
                ? err.message
                : "Unknown error",
        });
      });

    return () => controller.abort();
  }, [query]);

  function search(name: string) {
    setState({ status: "loading" });
    setQuery({ name });
  }

  return (
    <>
      <UsersFilter searching={state.status === "loading"} onSubmit={search} />
      <UsersResults
        state={state}
        name={query.name}
        actionError={actionError}
        onDeleted={removeUser}
        onDeleteError={setActionError}
      />
    </>
  );
}

type UsersResultsProps = {
  state: State;
  name: string;
  actionError: string | null;
  onDeleted: (id: string) => void;
  onDeleteError: (error: string) => void;
};

function UsersResults({ state, name, actionError, onDeleted, onDeleteError }: UsersResultsProps) {
  if (state.status === "loading") {
    return (
      <p
        data-testid="users-list-loading"
        className="animate-pulse text-slate-500 dark:text-slate-400"
      >
        Loading users…
      </p>
    );
  }

  if (state.status === "error") {
    return <ErrorAlert>Could not load users: {state.error}</ErrorAlert>;
  }

  if (state.users.length === 0) {
    return (
      <p data-testid="users-list-empty" className="text-slate-500 dark:text-slate-400">
        {name ? `No users match "${name}".` : "No users yet."}
      </p>
    );
  }

  return (
    <>
      {actionError && <ErrorAlert className="mb-4">{actionError}</ErrorAlert>}
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <tr>
            <th scope="col" className="w-12 py-2 pr-3">
              <span className="sr-only">Avatar</span>
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Name
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Email
            </th>
            <th scope="col" className="py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {state.users.map((user) => (
            <tr key={user.id} data-testid="users-list-row">
              <td className="py-2 pr-3">
                {/* Everyone gets the placeholder for now. alt="" because the name is right next to
                  it: screen readers would only repeat it. */}
                <img
                  data-testid="users-list-avatar"
                  src={avatarPlaceholder}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  className="size-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
              </td>
              <td className="py-2 pr-4" data-testid="users-list-name">
                {/* A link only when the API says the profile may be opened (showPath) */}
                {user.showPath ? (
                  <Link
                    to={user.showPath}
                    data-testid="users-list-name-link"
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {user.name || "(no name)"}
                  </Link>
                ) : (
                  user.name || "(no name)"
                )}
              </td>
              <td className="py-2 pr-4" data-testid="users-list-email">
                {user.email}
              </td>
              <td className="py-2 text-right whitespace-nowrap">
                {user.editPath && (
                  <EditUserLink to={user.editPath} userLabel={user.name || user.email} />
                )}
                {user.deletePath && (
                  <DeleteUserButton
                    endpoint={user.deletePath}
                    userLabel={user.name || user.email}
                    onDeleted={() => onDeleted(user.id)}
                    onError={onDeleteError}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
