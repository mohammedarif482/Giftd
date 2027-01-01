// The thin bar above the shop's header. This is the one file to edit to change it.
// Only one shows at a time. Set it to null for no bar. New words bring the bar back for people who closed the last one.
export type Announcement = { text: string; href?: string; action?: string };

export const announcement: Announcement | null = {
  text: "Every piece is handmade and comes straight from its maker.",
  href: "/explore",
  action: "Explore pieces",
};
