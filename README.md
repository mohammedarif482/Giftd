# Giftd marketplace

Next.js (App Router), React and TypeScript, with plain CSS.

    npm install
    npm run dev        # http://localhost:3000

Without a database it runs as a demo: the sample catalogue shows, but nobody can sign in, order or message.

## Setting up Supabase

1. Make a project at supabase.com. In its SQL Editor, run every file in `supabase/migrations`, in order, then
   `supabase/seed.sql` if you want the sample stores and pieces, and `supabase/demo-stories.sql` for example stories and highlights on them.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key. Restart `npm run dev`.
3. Under Authentication, URL Configuration, set the Site URL and add `http://localhost:3000/**` and `https://your-domain/**` as redirect URLs.
4. Under Authentication, Providers, turn on **Google** (it needs an OAuth client from Google Cloud) and **Phone** (it needs an
   SMS provider, and sending to Indian numbers needs DLT registration). Set the code length to 6. Phone settings also take
   test numbers with a fixed code, which is enough to try everything.
5. Sign in to Giftd once yourself, then make yourself the admin in the SQL Editor. Admins can only be added there.

        insert into public.admins select id from auth.users where email = 'you@example.com';

6. Open `/admin/stores`. The sample stores belong to nobody, so they can't sell yet: give each to an account.

Someone who signs in with Google one day and by phone the next gets two separate accounts.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Browse, search, category, gift filter, sort. Search results as all, products or makers |
| `/explore` | Pieces, makers and occasions in one mixed grid, with filters |
| `/stores/[slug]`, `/pieces/[slug]` | A maker's store, and one piece |
| `/bag`, `/orders` | Checkout for ready-made pieces, and the buyer's orders |
| `/messages` | The buyer's requests and chats with makers |
| `/wishlist`, `/account`, `/preferences`, `/sign-in` | Wishlist, details, settings |
| `/gift-cards`, `/contact` | Design a gift card and ask for it by email (nothing is sold or redeemed on the site yet), and how to reach you. The addresses are in `lib/contact.ts` |
| `/partner` | For makers: apply, then overview, requests, orders, pieces, stories, store |
| `/admin` | For you: overview, stores to approve, pieces, orders, requests, home page highlights, people |

## How selling works

- **Ready-made** pieces have a fixed price and go through the bag. A bag with pieces from three makers becomes three orders.
- **Personalised** pieces show "Starting from" and are ordered in chat. A request goes `requested` > `discussing` > `quoted` >
  `accepted`, or `cancelled`. Only the maker can quote. Sending an edited quote replaces the one before it, and both stay visible.
  The buyer accepts (which makes the order), asks for changes (back to `discussing`) or declines (`cancelled`).
- **Orders** go `placed` > `making` > `dispatched` > `delivered`, or `cancelled`.
- **No payment is taken.** Buyers and makers arrange it between them. `submit` in `components/bag-view.tsx` and `accept_quote`
  in the migration are where it will go.
- **Nobody is emailed or texted** about a new request, quote or order. They see it in the app.

## Where the rules are

Prices, statuses, approvals and who can see what are all enforced in `supabase/migrations`, not in the browser. Change them there.
`supabase/tests/run.sh` checks them on a throwaway Postgres on your own computer.

- `lib/catalogue.ts` loads stores and pieces, cached for five minutes and refreshed at once when one is edited in a portal.
- `components/auth.tsx` knows who is signed in, `components/shop.tsx` keeps the bag and wishlist in the browser.

## Design system

All of it lives in the tokens at the top of `app/globals.css`. Use a token, not a one-off value.

- **Type:** Figtree. Seven sizes (caption 12, small 13, body 14, lead 16, heading 18, title 26, display 40) and three weights (400 reading, 500 labels, 600 headings and prices).
- **Colour:** the three logo colours each have a job. `--action` red is for buying (add to bag, check out, the floating bag, highlight buttons) and the announcement bar. `--brand` green is for finding your way (search, messages, links, focus, whatever is selected), with `.go` for its filled buttons. `--mark` mustard is for small marks (counts, tags, gifts) and the Go to bag button (`.gold`), always with dark text. Then `--text`, `--bg`, `--surface`, `--border`, and `--success` and `--error` for states.
- **Icons:** Phosphor, through `Icon` in `components/ui.tsx`. Regular weight, filled when on. Categories use the two-tone `CraftIcon`.
- **Highlights:** admins edit the home page's under Highlights in the admin portal. Until they do, the built-in ones in `lib/highlights.ts` show. `featuredArtisans` there also picks who is in the Featured artisans cards and the Artist spotlight.
- **Makers' stories:** separate from the home page highlights. Makers add them under Stories in the partner portal, and a story plays for 24 hours from the ring around their photo, wherever it shows (`StoryPhoto` and `StoryRing` in `components/story-photo.tsx`). The ring turns grey once the whole story has been watched, which is remembered in the browser. Kept in a highlight, it stays on their store page. `lib/stories.ts` puts them together.
- **Makers' cover and photo:** makers add their own in the partner portal. Cover 2400 x 600, photo 600 x 600. Without a photo, initials show.
- **Announcement bar:** edit `lib/announcement.ts` for the words and link above the shop's header, or set it to `null` for no bar. Closing it lasts until the words change.
- **Search:** `lib/search.ts` finds pieces and stores for the suggestions and for the results pages, in the browser. Add words shoppers use for the same thing to `alike` at the top.
- **Explore:** edit `lib/explore.ts` for the order of the grid, how search results are mixed, which pieces suit which occasion, and the price ranges.
- **Sideways rows:** use `Slider` in `components/slider.tsx`. It adds the arrows and never leaves an item sliced.
- **Categories:** `components/filters.tsx`. One row of folder tabs that sticks under the header. What is chosen lives in the address.

## Before launch

Names of stores and makers come from the old app screens. Prices, making times, descriptions and which maker sells
what are sample content. Check you have the rights to the product photos before launch.

`npm run preview:build` makes a static single-page copy in `preview/dist`.
