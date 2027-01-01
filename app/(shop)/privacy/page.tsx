import { List, Mail, PlainPage } from "@/components/plain-page";

export const metadata = { title: "Privacy policy", description: "What Giftd keeps about you, why, and who can see it." };

export default function Page() {
  return (
    <PlainPage
      title="Privacy policy" updated="1 January 2027"
      lead="Giftd is a marketplace for handmade gifts. This page says what we keep about you, why we keep it, and who can see it."
      parts={[
        ["What we keep", <List key="a" items={[
          "Your account: your name, and the email address or mobile number you sign in with.",
          "Your delivery details: name, mobile number, address and PIN code, when you save them or place an order.",
          "Your orders, requests and quotes.",
          "Messages and photos you send to a maker.",
          "If you sell on Giftd: your store’s details, photos and pieces. These are public once your store is live.",
        ]} />],
        ["Signing in with Google", <p key="b">If you continue with Google, we receive your name, email address and profile picture link. We use them only to create your account and sign you in. We can’t see your Google password, and we don’t ask for your contacts, emails or files.</p>],
        ["How we use it", <p key="c">We use your details to run your account, pass your orders and requests to the right maker, show you your messages, and help when something goes wrong. We don’t sell your details or use them for advertising.</p>],
        ["Who can see it", <List key="d" items={[
          "The maker you order from sees your name, mobile number, delivery address and what you ordered.",
          "A conversation, and the photos in it, can be seen by you and that maker. The Giftd team can read it too, to help with a problem.",
          "Supabase stores our data and handles sign-in. Vercel hosts the website. They handle your details for us, and their servers may be outside India.",
          "We may share details when the law requires it.",
        ]} />],
        ["What stays on your device", <p key="e">Your browser remembers things like that you are signed in, your bag and your recent searches, so the site works as you expect. Clearing your browser’s data for this site removes them.</p>],
        ["How long we keep it", <p key="f">We keep your details while you have an account. If you ask us to delete your account, we delete it along with your conversations. We may keep records of past orders where we or the maker need them for tax, legal or dispute reasons.</p>],
        ["Your choices", <p key="g">You can change your delivery details on your account page. To get a copy of your details, correct them, delete your account, or make a complaint about how we handle them, write to <Mail />.</p>],
        ["Changes to this page", <p key="h">If we change how we use your details, we will update this page and the date at the top.</p>],
      ]}
    />
  );
}
