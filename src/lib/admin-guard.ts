import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidSession } from "./auth";

/** Server actions / route handlers must re-check the admin session themselves. */
export async function isAdmin() {
  return isValidSession((await cookies()).get(ADMIN_COOKIE)?.value);
}
