import type { Auth } from "../auth.ts";
import type {
  RegistrationData,
  RegisteredUser,
  UserRegistrar,
} from "../services/ports.ts";

/**
 * Registers accounts through Better Auth so password hashing, account rows and
 * email uniqueness stay owned by the auth library.
 */
export class BetterAuthUserRegistrar implements UserRegistrar {
  private readonly auth: Auth;

  constructor(auth: Auth) {
    this.auth = auth;
  }

  async register(data: RegistrationData): Promise<RegisteredUser> {
    const created = await this.auth.api.signUpEmail({
      body: {
        name: data.name,
        email: data.email,
        password: data.password,
      },
    });
    return { id: created.user.id };
  }
}
