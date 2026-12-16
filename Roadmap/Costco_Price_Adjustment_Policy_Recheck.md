# Costco Canada price adjustment policy: what we know, what to recheck

**Status:** open. Recheck by **2027-03-16** (quarterly), or sooner on any trigger below.
**Asked by Maxim, 2026-12-16:** *"a desk agent at costco told shoppers that drops on fresh products (fruits, vegetable,
milk, egg, ..etc) dont get a price adjustment but on my last visit they told me that any saving panel even these
categories are getting a price adjustment but if the price drop without a mentionned saving these dont get price
adjustment … can you make sure based on costco canada's policy what is the real policy"*, then *"add the FAQ and
document this in the roadmap to be rechecked later"*.

## 1. What Costco Canada publishes (read 2026-12-16)

| Page | Document | Published | Says |
| --- | --- | --- | --- |
| [Price adjustment policy for warehouse items](https://customerservice.costco.ca/app/answers/answer_view/a_id/1017287) | CCSS124 v3.0 | 2025-09-10 | *"We will honour price adjustment requests for purchases made in-warehouse within 30 days from the date of purchase."* *"The item must be in stock (excluding demonstration merchandise) and within the valid promotional dates when requesting a price adjustment."* Ask at the Membership Counter. |
| [Price Adjustment – Costco.ca Orders](https://customerservice.costco.ca/app/answers/answer_view/a_id/1017251) | CCSS88 v5.0 | 2025-09-10 | A credit for *"the difference between the price paid and the current lower price on Costco.ca"* if the order was placed within 30 days before the price changed. Online form. No warehouse ↔ costco.ca matching. Excluded: gold/silver bars and bullion, gift cards, live event tickets; some promotions (Spend & Get, Buy More Save More) may not be available. |
| [Does Costco Grocery price match with the warehouse?](https://customerservice.costco.ca/app/answers/answer_view/a_id/1017553) | CCSS390 v3.0 | 2026-02-02 | *"Costco Grocery does not price match with the non-delivery prices at the warehouse."* |
| [Grocery FAQs](https://customerservice.costco.ca/app/answers/answer_view/a_id/1017427) | CCSS264 v3.0 | 2025-09-10 | Nothing on price adjustments. |

**Not in any published page:** fresh food, produce, milk, eggs, meat, bakery, markdowns, "manager's specials", or a
price that drops without a published saving. The written policy neither includes nor excludes fresh food.

## 2. What the warehouse desks say (reported by Maxim)

- One desk agent: fresh products never get a price adjustment. **Not supported by the written policy.**
- Another desk agent (Maxim's latest visit): any published saving is adjusted, fresh categories included; a price that
  went down with no saving is not. **Consistent with the written policy:** the warehouse page ties an adjustment to
  "the valid promotional dates", which a plain shelf price change does not have.
- November 2026: clementines (queue #12962–12967) refused at the desk on a lower shelf price with no saving
  (`backend/lib/freshProduce.js`, rule 8e).

## 3. What PriceBack does today

| Case | App rule | Matches the policy? |
| --- | --- | --- |
| A Costco saving (Same-Day, coupon book, costco.ca, flyer) on any product, fresh included | a drop (savings path) | yes |
| Fresh fruit or vegetables, lower shelf price, no saving | never a drop (rule 8e, `freshProduce.js`) | yes (desk practice) |
| Milk, eggs, meat, bakery, lower shelf price, no saving | can be a drop (not in the fresh list) | **open question**, see §5 |
| costco.ca online order, any lower costco.ca price | online savings reach online purchases (rule 8h, Priceback #930) | yes |
| Warehouse purchase vs a costco.ca price (or the reverse) | never (online-only savings stay online) | yes |
| 30 days from purchase, item in stock, saving still running | the claim window and the saving's end date (rules 3, 9) | yes |

## 4. What shoppers are told (2026-12-16)

The FAQ entry *"Does Costco adjust the price of fresh food (fruit, vegetables, milk, eggs, meat)?"*, EN and FR:

- the website home page FAQ and its FAQPage structured data (Priceback-Website #43, live);
- the app's Help screen, `profile.helpFaq17Q` / `helpFaq17A` (Priceback PR, ships in the next build);

*"Yes, when the lower price is a Costco saving … that starts within 30 days of your purchase. Ask at the membership
counter while the saving is still running and the item is in stock. A fresh item whose shelf price simply went down,
with no saving behind it, is usually not adjusted … For a costco.ca order, Costco credits any lower costco.ca price
within 30 days."* Change both copies together.

## 5. Open question for Maxim

Should **milk, eggs, meat and bakery** follow the fresh fruit and vegetable rule (a drop from a published saving only,
never from a price that simply went down)? Recommended: yes, by the same desk logic, but confirm at a membership counter
first, since it is desk practice, not written policy. If yes: extend `freshProduce.js` (Same-Day category ids, the
desk's flag) and say "fresh food" instead of "fresh fruit and vegetables" in the FAQ, both copies.

## 6. How to recheck

1. Re-read the four pages in §1. Compare each document's number, version and published date with the table. A new
   version means read the full text again.
2. Search the Costco Canada customer-service answers for "price adjustment" and note any new answer.
3. Ask one membership counter (ideally two warehouses, one in Quebec) the two questions: is a published saving on a
   fresh item adjusted? is a lower fresh shelf price with no saving adjusted?
4. Check the desk's refused claims and shoppers' feedback for a fresh-food refusal on a saving (would contradict §2).
5. Record the date and the result below; move the next recheck date.

**Triggers for an early recheck:** a shopper refused on a published saving for a fresh item; a new document version of
CCSS124 or CCSS88; a Costco announcement about price adjustments; a support email that contradicts the FAQ.

## Log

| Date | Who | Result |
| --- | --- | --- |
| 2026-12-16 | Claude (Maxim's request) | Pages in §1 read; fresh food not mentioned; desk practice per §2; FAQ added (website #43, app). Open: §5. |
