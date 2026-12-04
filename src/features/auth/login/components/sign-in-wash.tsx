// The soft purple wash at the top of the subscribe and sign-in surfaces.
// Render inside a `relative overflow-hidden` container.
export function SignInWash() {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary-100/40 to-transparent"
      aria-hidden="true"
    />
  );
}
