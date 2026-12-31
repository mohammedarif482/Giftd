# Giftd marketplace

Next.js (App Router), React and TypeScript, with plain CSS.

    npm install
    npm run dev        # http://localhost:3000

| Route | What it does |
| --- | --- |
| `/` | Browse, search, category, gift filter, sort, pieces or makers |
| `/explore` | Pieces, makers and occasions in one mixed grid, with occasion, craft, price and artist filters |
| `/stores/[slug]` | A maker's store: shelves, search, inline options, gallery |
| `/pieces/[slug]` | One piece: options, quantity, save, ask for changes |
| `/bag` | Bag by maker, delivery form, demo order |
| `/saved`, `/messages` | Saved pieces, conversations with makers |
| `/account`, `/preferences` | Demo profile and settings, kept in the browser. There is no sign-in yet |

## Design system

All of it lives in the tokens at the top of `app/globals.css`. Use a token, not a one-off value.

- **Type:** Figtree. Seven sizes (caption 12, small 13, body 14, lead 16, heading 18, title 26, display 40) and three weights (400 reading, 500 labels, 600 headings and prices).
- **Colour:** the three logo colours each have a job. `--action` red is for buying (add to bag, check out, the floating bag, highlight buttons). `--brand` green is for finding your way (search, messages, links, focus, whatever is selected), with `.go` for its filled buttons. `--mark` mustard is for small marks (counts, tags, gifts) and the Go to bag button (`.gold`), always with dark text. Then `--text`, `--bg`, `--surface`, `--border`, and `--success` and `--error` for states.
- **Icons:** Phosphor, through `Icon` in `components/ui.tsx`. Regular weight, filled when on. Categories use the two-tone `CraftIcon`.
- **Highlights:** edit `lib/highlights.ts`. Offers go in the `offers` list there and show first in Today’s updates. `featuredArtisans` picks who is in the Featured artisans cards and the Artist spotlight below them. Real customer stories go in `customerStories`.
- **Makers' cover and photo:** set `cover` and `photo` for each store in `lib/data.ts`. Cover 2400 x 600, photo 600 x 600, both .jpg in `public/img`. Without a photo, initials show.
- **Explore:** edit `lib/explore.ts` for the order of the grid, which pieces suit which occasion, and the price ranges.
- **Sideways rows:** use `Slider` in `components/slider.tsx`. It adds the arrows and never leaves an item sliced.
- **Categories:** `components/filters.tsx`. One row of folder tabs that sticks under the header. What is chosen lives in the address.

## Where to connect the backend

- `lib/data.ts` holds the sample catalogue. Views read it through the functions at the bottom of the file.
- `components/shop.tsx` holds the bag, saved pieces, messages and orders, in localStorage under `giftd-v1`.
- `submit` in `components/bag-view.tsx` is where payment goes. Recalculate prices on the server.

Names of stores and makers come from the old app screens. Prices, making times, descriptions and which maker sells
what are sample content. Check you have the rights to the product photos before launch.

`npm run preview:build` makes a static single-page copy in `preview/dist`.
# Giftd
