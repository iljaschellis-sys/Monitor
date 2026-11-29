import { authClient, authEnabled } from "./client";

export type CurrentUser = {
  id: string;
  displayName: string | null;
  primaryEmail: string | null;
  profileImageUrl: string | null;
};

const DEV_USER: CurrentUser = {
  id: "dev-user",
  displayName: "Dev User",
  primaryEmail: "dev@local",
  profileImageUrl: null,
};

export function useCurrentUserState(): {
  user: CurrentUser | null;
  isPending: boolean;
} {
  const session = authClient.useSession();
  if (!authEnabled) {
    return { user: DEV_USER, isPending: false };
  }
  if (session.isPending) {
    return { user: null, isPending: true };
  }
  const u = session.data?.user;
  if (!u) {
    return { user: null, isPending: false };
  }
  return {
    user: {
      id: u.id,
      displayName: u.name ?? null,
      primaryEmail: u.email ?? null,
      profileImageUrl: u.image ?? null,
    },
    isPending: false,
  };
}

export function useCurrentUser(): CurrentUser | null {
  return useCurrentUserState().user;
}
