import { List, Mail, PlainPage } from "@/components/plain-page";

export const metadata = { title: "Terms of service", description: "How buying and selling on Giftd works." };

export default function Page() {
  return (
    <PlainPage
      title="Terms of service" updated="1 January 2027"
      lead="These terms cover using Giftd to buy or sell handmade pieces. By using the site, you agree to them."
      parts={[
        ["What Giftd does", <p key="a">Giftd brings buyers and independent makers together. Each piece is made and sold by the maker named on it, so your purchase is between you and that maker.</p>],
        ["Your account", <p key="b">Give correct details and keep your sign-in to yourself. You must be 18 or older, or have a parent or guardian’s permission, to order or sell.</p>],
        ["Orders and quotes", <List key="c" items={[
          "Ready-made pieces are ordered from your bag at the price shown.",
          "Personalised pieces start with a request. The maker sends a quote with a price and a making time, and it becomes an order only when you accept it.",
          "Making times are estimates. Handmade pieces can differ a little from their photos.",
        ]} />],
        ["Payment", <p key="d">Giftd doesn’t take payments on the site at the moment. You and the maker arrange payment between you.</p>],
        ["Cancelling and problems", <p key="e">You can cancel an order yourself until the maker starts on it. After that, or if a piece arrives damaged or wrong, message the maker first. If you can’t sort it out together, write to us and we will try to help. Nothing here takes away rights you have under consumer law.</p>],
        ["Selling on Giftd", <List key="f" items={[
          "We review each store before it goes live, and may pause or remove one that breaks these terms.",
          "Sell only what you have the right to sell, describe it honestly, and make and send what you agreed.",
          "Use a buyer’s details only for their order.",
          "You are responsible for your own taxes and any licences you need.",
        ]} />],
        ["Your photos and words", <p key="g">What you upload stays yours. You let us show it on Giftd so the service can work. Only upload things you have the right to use.</p>],
        ["Using the site fairly", <p key="h">Don’t use Giftd to break the law, mislead or harass anyone, or interfere with the site. We may close accounts that do.</p>],
        ["Our responsibility", <p key="i">We work to keep the site running well, but can’t promise it will always be available or free of mistakes. As far as the law allows, we aren’t responsible for what makers and buyers do.</p>],
        ["Law and changes", <p key="j">These terms follow the laws of India. If we change them, we will update this page and the date at the top.</p>],
        ["Contact", <p key="k">Questions or complaints: <Mail />.</p>],
      ]}
    />
  );
}
