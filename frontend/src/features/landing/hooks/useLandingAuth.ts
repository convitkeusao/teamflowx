import { useGetAccountQuery } from "@/features/profile/api/account-query";

export function useLandingAuth() {
  const { currentData } = useGetAccountQuery();
  const signedIn = Boolean(currentData?.user);
  return { signedIn, destination: signedIn ? "/dashboard" : "/auth" };
}
