# App Store listing copy (App Store Connect), current

The one source for the text pasted into App Store Connect. Edit here first, then paste.
**Every description, in every language, keeps the SUBSCRIPTIONS block and the three legal links at the end.**
Removing them blocked 3.6.9 (Guideline 3.1.2, `App_Store_Rejections.md` §4).

Rules for this copy:
- "Free trial" / "essai gratuit" is used **only** for *Unlimited Monthly (Free Week)*, which has a live 1-week
  free introductory offer in App Store Connect (`priceback_unlimited_monthly_trial`). Never for any other plan (§1).
- No fixed price in the text. Prices differ by storefront; the app shows the live store price.
- No retailer name in Keywords (5.2.1). Nominative use in the description plus the disclaimer is fine.

---

## Promotional text (170 characters max, can change without a new submission)

Black Friday 2026 (live from 2026-11-28; swap back to the evergreen text after Boxing Day):

The offer is the `BLACK` promo code (`Operations/Free_Week_And_Promo_Codes_Console_Setup.md`): 20% off the first
payment (monthly 4.99 → 3.99, annual 49.99 → 39.99), new subscribers only, Canada only, Apple offer codes expire
Jan 1, 2027 (Dec 31 still valid). Keep the code out of the Description (it expires; the description needs a review to
change).

EN (161):
```
Black Friday: code BLACK takes 20% off your first month or year of PriceBack Unlimited. New subscribers in Canada, until Dec 31. Scan receipts, catch every drop.
```

FR (160):
```
Vendredi fou : le code BLACK donne 20 % de rabais sur votre 1er mois ou 1re année d’Illimité. Nouveaux abonnés au Canada, jusqu’au 31 déc. Numérisez vos reçus !
```

Evergreen:

EN:
```
Now with Best Buy! Scan your receipts and PriceBack watches every price for you. When it drops, claim your money back in minutes.
```

FR:
```
Maintenant avec Best Buy ! Numérisez vos reçus et PriceBack surveille chaque prix pour vous. S'il baisse, réclamez votre argent en quelques minutes.
```

Never promise a refund on a Black Friday / Cyber Monday / Boxing Day price itself: Best Buy does not price-match those
(`shared/storePolicyPeriods.js`, the `excludes` periods).

### Ads lines: only once the iOS build shows ads (2026-12-16)

The descriptions below match the live listing (4.2.1, read from the public App Store lookup on 2026-12-16). They
carry **no ads wording**, because the iOS app links no ads SDK (plan 19, decision D9: iOS stays ad-free). An earlier
version of this file had an "EARN FREE CREDITS / watch a short video" block and "with no ads" in the SUBSCRIPTIONS
paragraph; the live listing never had them. Pasting them while iOS shows no ads describes a feature the app does not
have (Guideline 2.3.1, accurate metadata). Add them back only when an iOS build that shows ads is approved, and the
video block only when rewarded ads are on (decision D7):

EN, before YOUR DATA, YOUR CONTROL (rewarded ads only):
```
EARN FREE CREDITS
Watch a short video whenever you like and earn free credits to unlock more price drops. It's optional, and subscribers enjoy everything ad-free.
```
EN, SUBSCRIPTIONS, first paragraph: "… for unlimited scans and price drops, with no ads:"

FR, avant VOS DONNÉES, VOTRE CONTRÔLE (vidéos récompensées seulement) :
```
GAGNEZ DES CRÉDITS GRATUITS
Regardez une courte vidéo quand vous le voulez et gagnez des crédits gratuits pour débloquer plus de baisses de prix. C'est facultatif, et les abonnés profitent de tout sans publicité.
```
FR, ABONNEMENTS, premier paragraphe : « … pour des numérisations et des baisses de prix illimitées, sans publicité : »

The Play listing is edited in Play Console. For the Android ads release, "Unlimited: no ads" may stay; a video
line only with rewarded ads (plan 19 §10).

---

## Description, English (en-CA)

```
Prices drop after you shop. Get that money back.

Costco and Best Buy refund the difference when a price drops within their price-adjustment window, but only if you notice. PriceBack notices for you, so every drop turns into money back in your pocket.

HOW IT WORKS
• Snap your receipt: paper, e-receipt or a Costco app screenshot. No typing.
• PriceBack reads every item, price and purchase date for you.
• We keep watching the official prices of everything you bought.
• The moment a price drops, you get an alert with the exact amount to claim.
• Tap Claim for a ready-made script, email or counter checklist. Done in minutes.

NOW WITH BEST BUY
Big-ticket electronics mean big price drops. Scan your Best Buy receipts and PriceBack tracks your TVs, laptops and headphones just like your Costco haul.

SHOP SMARTER, BEFORE YOU BUY
• Price Checker: scan or search any item to see the official price, whether it's a good deal, and which nearby warehouses have it in stock.
• Deals and Warehouse prices: browse current savings by category, sales, your purchases or what's in stock.
• Price history: see how a price has moved before you decide.

WATCH YOUR SAVINGS GROW
• Every refund you claim, and your total saved, in one place.
• Export a PDF report anytime.

YOUR DATA, YOUR CONTROL
Your receipts are backed up to your account, so they survive a reinstall. Download everything or delete your account from Profile at any time. We never sell your data.

SUBSCRIPTIONS
PriceBack is free to start with pay-as-you-go credits. PriceBack Unlimited is an optional auto-renewable subscription for unlimited scans and price drops:
• Unlimited Monthly: billed every month.
• Unlimited Annual: billed every year.
• Unlimited Monthly (Free Week): a 1-week free trial for eligible new subscribers, then billed every month.
The price for your region is shown in the app before you buy. Payment is charged to your Apple Account when you confirm the purchase, or at the end of the free trial. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period, and your account is charged for renewal within 24 hours before that. Manage or cancel anytime in your Apple Account settings. Any unused part of a free trial ends when you buy a subscription.

Terms of Use (EULA): https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Terms of Service: https://priceback.ca/terms-of-service
Privacy Policy: https://priceback.ca/privacy-policy
Support: https://priceback.ca/support

PriceBack is independent and is not affiliated with, endorsed by, or sponsored by Costco Wholesale, Best Buy or any other retailer named in this app. Retailer names only identify whose price-adjustment policy applies.
```

## Description, French (fr-CA)

```
Les prix baissent après vos achats. Récupérez la différence.

Costco et Best Buy remboursent la différence quand un prix baisse pendant leur période d'ajustement de prix, mais seulement si vous le remarquez. PriceBack le remarque pour vous : chaque baisse devient de l'argent remis dans vos poches.

COMMENT ÇA MARCHE
• Prenez votre reçu en photo : papier, reçu électronique ou capture de l'application Costco. Rien à taper.
• PriceBack lit chaque article, son prix et la date d'achat pour vous.
• Nous surveillons les prix officiels de tout ce que vous avez acheté.
• Dès qu'un prix baisse, vous recevez une alerte avec le montant exact à réclamer.
• Touchez Réclamer pour un texte, un courriel ou une liste prête pour le comptoir. C'est fait en quelques minutes.

MAINTENANT AVEC BEST BUY
Électronique chère, grosses baisses de prix. Numérisez vos reçus Best Buy et PriceBack suit vos téléviseurs, ordinateurs portables et écouteurs comme vos achats Costco.

MAGASINEZ MIEUX, AVANT D'ACHETER
• Vérificateur de prix : numérisez ou cherchez un article pour voir le prix officiel, savoir si c'est une bonne affaire et quels entrepôts proches l'ont en stock.
• Aubaines et prix en entrepôt : parcourez les rabais par catégorie, les soldes, vos achats ou ce qui est en stock.
• Historique des prix : voyez comment un prix a évolué avant de décider.

REGARDEZ VOS ÉCONOMIES GRANDIR
• Chaque remboursement réclamé et votre total économisé, au même endroit.
• Exportez un rapport PDF à tout moment.

VOS DONNÉES, VOTRE CONTRÔLE
Vos reçus sont sauvegardés dans votre compte et survivent à une réinstallation. Téléchargez tout ou supprimez votre compte depuis Profil à tout moment. Nous ne vendons jamais vos données.

ABONNEMENTS
PriceBack est gratuit pour commencer, avec des crédits à l'utilisation. PriceBack Illimité est un abonnement facultatif à renouvellement automatique pour des numérisations et des baisses de prix illimitées :
• Illimité mensuel : facturé chaque mois.
• Illimité annuel : facturé chaque année.
• Illimité mensuel (semaine gratuite) : un essai gratuit d'une semaine pour les nouveaux abonnés admissibles, puis facturé chaque mois.
Le prix pour votre région est affiché dans l'application avant l'achat. Le paiement est débité de votre compte Apple à la confirmation de l'achat, ou à la fin de l'essai gratuit. L'abonnement se renouvelle automatiquement sauf s'il est annulé au moins 24 heures avant la fin de la période en cours, et le renouvellement est facturé dans les 24 heures qui précèdent. Gérez ou annulez à tout moment dans les réglages de votre compte Apple. Toute partie inutilisée d'un essai gratuit prend fin à l'achat d'un abonnement.

Conditions d'utilisation (CLUF) : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Conditions de service : https://priceback.ca/terms-fr
Politique de confidentialité : https://priceback.ca/privacy-fr
Assistance : https://priceback.ca/support-fr

PriceBack est indépendant et n'est ni affilié à Costco Wholesale, à Best Buy ni à aucun autre détaillant nommé dans cette application, ni approuvé ou commandité par eux. Les noms des détaillants servent uniquement à indiquer quelle politique d'ajustement de prix s'applique.
```

---

## History

- 2026-07-11: first description (Costco only, "FREE TO START" pricing paragraph, no legal links). Approved then;
  Apple's automated check did not yet require the Terms link. Kept in git: `2232e1f7:marketing/app-store-description.md`.
- 2026-11 (before 3.6.9): rewritten for Best Buy, Price Checker, Deals, rewarded credits, by a Claude session on
  another account. It dropped the pricing paragraph and has no legal links → 3.6.9 blocked, 2026-11-28.
- 2026-11-28: SUBSCRIPTIONS block + legal links added to EN and FR; promotional text refreshed.
