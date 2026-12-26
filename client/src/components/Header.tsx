import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { apolloClient } from "../lib/apollo";
import { signOut, useSession } from "../lib/auth-client";
import { Avatar } from "./Avatar";
import { Brand } from "./Brand";
import { LogInIcon, LogOutIcon, PenIcon } from "./Icons";

export function Header() {
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [signingOut, setSigningOut] = useState(false);

  const user = session?.user;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    const { error } = await signOut();
    if (!error) {
      await apolloClient.clearStore();
      navigate("/");
    }
    setSigningOut(false);
  }

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Brand />

        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end className="site-nav-link">
            Journal
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className="site-nav-link">
              My posts
            </NavLink>
          )}
        </nav>

        <div className="site-header-actions">
          {isPending ? (
            <div className="nav-loading" aria-hidden="true">
              <span />
              <span />
            </div>
          ) : user ? (
            <>
              <Link
                to="/write"
                state={{ from: location.pathname }}
                className="btn btn-primary btn-sm header-write"
              >
                <PenIcon width={16} height={16} />
                <span>Write</span>
              </Link>
              <Link to="/dashboard" className="user-chip" title="My posts">
                <Avatar name={user.name} image={user.image} size="sm" />
                <span className="user-chip-name">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                className="icon-btn"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOutIcon width={18} height={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/signin" className="btn btn-ghost btn-sm header-signin">
                <LogInIcon width={16} height={16} />
                <span>Sign in</span>
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
