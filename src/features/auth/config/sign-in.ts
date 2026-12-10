import "server-only";

export const signInPath = "/sign-in";

const entryPaths = [
  signInPath,
  "/administrator-access",
  "/fire-responder/sign-in",
  "/establishment-owner/sign-in",
];

function providerDestination(value?: string) {
  const target = value?.trim();
  if (!target) return undefined;
  const pathname = target.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  return entryPaths.includes(pathname) ? undefined : target;
}

export const sharedProvider = providerDestination(process.env.FIRE_GUARD_SIGN_IN_URL);
export const legacyAdminProvider = providerDestination(process.env.FIRE_GUARD_ADMIN_SIGN_IN_URL);

export function getSignInPostPath() {
  const endpoint = process.env.FIRE_GUARD_SIGN_IN_POST_PATH?.trim();
  return endpoint && /^\/(?!\/)[^\\\s?#]+$/.test(endpoint) ? endpoint : undefined;
}
