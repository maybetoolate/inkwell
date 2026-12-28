import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSession } from "./auth-client";
import { safeNextPath } from "./format";

export function useAuthRedirect() {
  const navigate = useNavigate();
  const location = useLocation();
  const next = safeNextPath(location.search);
  const { data: session } = useSession();

  useEffect(() => {
    if (session) navigate(next, { replace: true });
  }, [session, next, navigate]);

  return { navigate, location, next };
}
