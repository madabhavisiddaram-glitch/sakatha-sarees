import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { photoUrl } from '../utils/api.js';
import { numberWord, rupees } from '../utils/format.js';

export function About() {
  const { name, categories } = useShop();
  const count = numberWord(categories.length);
  return (
    <>
      <section className="about-top">
        <div className="wrap">
          <h1>One shop, {count} ways to weave a saree</h1>
          <p>
            {name} sells sarees from {count} Indian weaving traditions. We keep the range small so you can see what
            makes each one different, and choose the one that suits the day you have in mind.
          </p>
        </div>
      </section>
      <section className="wrap page-pad">
        <h2>The weaves</h2>
        <ul className="weave-list">
          {categories.map((weave) => (
            <li key={weave.slug}>
              <Link to={`/?weave=${weave.slug}`}>
                <div className="img-frame">
                  <img src={photoUrl(weave.photo)} alt="" loading="lazy" />
                </div>
                <div>
                  <h3>{weave.name}</h3>
                  <p className="muted">{weave.origin}</p>
                  <p>{weave.note}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="wrap prose about-end">
        <h2>How we describe our sarees</h2>
        <p>
          Every listing gives the fabric, the length, whether a blouse piece is included and how to wash it. Colours can
          look slightly different from one screen to another. If you want to be sure of a shade before you order, write
          to us and we will send photos taken in daylight.
        </p>
        <Link className="btn" to="/contact">
          Contact us
        </Link>
      </section>
    </>
  );
}

export function ShippingReturns() {
  const shop = useShop();
  return (
    <article className="wrap page-pad prose">
      <h1>Shipping and return policy</h1>
      <h2>Shipping</h2>
      <ul>
        <li>
          Shipping is free on orders over {rupees(shop.freeOver)}. Below that, it costs {rupees(shop.shippingFee)}.
        </li>
        <li>We ship within India.</li>
        <li>
          Orders leave us within 2 working days of being confirmed and usually arrive within 7 working days after that.
        </li>
        <li>We send you the tracking number once the parcel is on its way.</li>
      </ul>
      <h2>Returns</h2>
      <ul>
        <li>You can ask to return a saree within {shop.returnDays} days of delivery.</li>
        <li>
          It must be unworn and unwashed, with its tags on and any fall, pico or blouse stitching not yet done.
        </li>
        <li>
          If you changed your mind, you pay for return shipping. If the saree is faulty or not what you ordered, we pay.
        </li>
      </ul>
      <h2>Damaged or wrong saree</h2>
      <p>
        Send us photos within 48 hours of delivery and we will replace the saree or refund you in full. A short unboxing
        video helps, but is not required.
      </p>
      <h2>Refunds</h2>
      <p>
        Once the saree reaches us and passes a check, we refund your original payment method within 7 working days.
      </p>
      <h2>What to expect from handloom</h2>
      <p>
        Small slubs, slight shifts in a motif and small differences in shade are part of handwoven cloth and are not
        faults.
      </p>
      <h2>Start a return</h2>
      <p>
        <Link to="/contact">Write to us</Link> with your name and what you ordered, and we will reply with the return
        address.
      </p>
    </article>
  );
}

export function Privacy() {
  const { email } = useShop();
  return (
    <article className="wrap page-pad prose">
      <h1>Privacy policy</h1>
      <h2>What we collect</h2>
      <ul>
        <li>Your email address, if you subscribe to our newsletter.</li>
        <li>
          Your name, email address, phone number and message, if you use the contact form or send an order request. This
          includes any delivery address you write there.
        </li>
      </ul>
      <h2>How we use it</h2>
      <p>
        We use your details to answer you, handle your order and send the newsletter you asked for. We do not sell them.
        We share a delivery address only with the courier who brings your parcel.
      </p>
      <h2>What stays in your browser</h2>
      <p>
        Your cart is saved in your own browser so it is still there when you come back. This site has no advertising or
        analytics trackers.
      </p>
      <h2>Your choices</h2>
      <p>
        You can ask to see, correct or delete the details we hold about you, or to leave the newsletter, by writing to{' '}
        <a href={`mailto:${email}`}>{email}</a>.
      </p>
      <h2>Complaints</h2>
      <p>
        If you are unhappy with how we handled your details, <Link to="/contact">contact us</Link> and we will look into
        it.
      </p>
    </article>
  );
}

export function NotFound() {
  return (
    <div className="wrap state">
      <h1>We could not find that page</h1>
      <p>The link may be old. The sarees are all in the shop.</p>
      <Link className="btn" to="/">
        Go to the shop
      </Link>
    </div>
  );
}
