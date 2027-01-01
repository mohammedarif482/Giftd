/** @type {import("next").NextConfig} */
export default {
  // Hides the round "N" badge that only shows in development. Errors still open their own screen.
  devIndicators: false,
  // The wishlist used to live at /saved
  redirects: async () => [{ source: "/saved", destination: "/wishlist", permanent: true }],
};
