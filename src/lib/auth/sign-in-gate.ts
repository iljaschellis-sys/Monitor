export type SignInGateState = "pending" | "signed_in" | "signed_out";

export function resolveSignInGateState({
  isPending,
  hasUser,
}: {
  isPending: boolean;
  hasUser: boolean;
}): SignInGateState {
  if (isPending) return "pending";
  return hasUser ? "signed_in" : "signed_out";
}
