# App Store listing copy (App Store Connect), current: 4.3.0

The one source for the text in App Store Connect. Edit here first, then paste. Google Play has its own file:
`Play_Store_Listing_Copy.md`. Everything below was entered for version **4.3.0** (the ads version) on 2026-12-31 and
read back after a reload.

**Every description, in every language, keeps the SUBSCRIPTIONS block and the legal links at the end.**
Removing them blocked 3.6.9 (Guideline 3.1.2, `App_Store_Rejections.md` §4).

## Rules for this copy

- **Every claim must exist in the code of the version being submitted.** Check it against the release tag, not from
  memory and not against the older text. The table "Claim → code" below is the list to redo at each release. On
  2026-12-31 that check found false claims in the live texts and in the review notes (a PDF report, "Download
  everything", a free week, buttons that had been renamed).
- **Feature order (Maxim, 2026-12-31):** price drop detection first, then the shopping list, then warehouse prices,
  hidden savings, deals, the receipt scanner, the claim steps, and the rest. Every feature of the app is named.
- **Hidden savings (Maxim's definition):** a saving that runs in the warehouse and is **not** in Costco's official
  flyer. Never use the words for a flyer saving.
- **The aim is downloads,** and through them subscriptions, credits and ads.
- No free-period words ("free trial", "free week", "essai gratuit"): the app does not offer the free week.
- No fixed price. Prices differ by storefront; the app shows the live store price.
- **Retailer names:** never in the name or the subtitle (5.2.1, 2.3.7). They are in the keywords, in the description
  and in the screenshot captions, always with the independence line. `costco` and `best buy` have been in the keyword
  field of approved versions; removing them would lose the ranking they bring.
- Never mention a feature only administrators see.
- The French text is Quebec French.

## Name, subtitle and keywords

| Field | English (Canada) | French | French (Canada) |
|---|---|---|---|
| Name (30) | PriceBack | PriceBack | PriceBack |
| Subtitle (30) | Track price drops, get refunds | Baisses de prix, remboursement | Baisses de prix, remboursement |
| Keywords (100) | `receipt,refund,price,drop,adjustment,match,grocery,deals,savings,best buy,costco,canada,tracker,list` (100) | `reçu, remboursement, baisse de prix, ajustement de prix, Canada,  promotions, économies, Costco` (95) | `reçu,baisse,ajustement,costco,best buy,rabais,circulaire,promotions,économies,canada,épicerie,liste` (99) |

How Apple reads them: it joins words from the name, the subtitle and the keywords by itself, so a word is written
once, in one place only, with commas and no spaces. The description is not searched. Measured positions and the
reasons: `Marketing-Plan/08-aso-costco-search.md`.

**French (Canada) was added with 4.3.0.** Before, the app had only "French", and the Canadian store did rank it on
those words. French (Canada) repeats every one of them (in its keywords or its subtitle) and adds new ones, so nothing
is lost whichever field Apple reads in Canada. The "French" keywords were left as they were, so that today's positions are not
touched: compare the two after a few weeks before changing them.

The name can change only together with a version that is being prepared. A longer name with a description in it
(the closest rivals all have one) is the strongest change left; it is Maxim's decision.

## Promotional text (170 characters, can change without a new submission)

English (156):
```
Price drops caught for you, a shopping list with your Costco's prices, and hidden savings that aren't in the flyer. Plan before you go, claim after you buy.
```

French and French (Canada) (148):
```
Vos baisses de prix détectées, une liste d'achats aux prix de votre Costco et des rabais cachés, absents de la circulaire. Planifiez, puis réclamez.
```

Also placed on the live 4.2.5 page on 2026-12-31: the Black Friday text (code `BLACK`) promised an offer that ended
that night. **When an offer has an end date, write the date to remove it in the Task Log.**

## What's New in 4.3.0

English (Canada):
```
PriceBack stays free to use, now with a few small ads. They help pay for price tracking, and the Unlimited plan has none.
• More Costco receipts are read right the first time
• The purchase date is now the one on the receipt, even in a screenshot
• Large photos upload more reliably
• Price pages clearly show which warehouse a price is from
• Your member number stays hidden, even on a blurry receipt
```

French and French (Canada):
```
PriceBack reste gratuit, avec maintenant quelques petites publicités. Elles aident à financer le suivi des prix, et le forfait Illimité n'en affiche aucune.
• Plus de reçus Costco sont lus correctement dès la première fois
• La date d'achat est bien celle du reçu, même dans une capture d'écran
• Les grandes photos sont envoyées de façon plus fiable
• Les pages de prix indiquent clairement l'entrepôt concerné
• Votre numéro de membre reste masqué, même sur un reçu flou
```

## Description, English (Canada) (3277 of 4,000)

```
Prices drop after you shop. Get that money back.

Costco and Best Buy refund the difference when a price drops within their price-adjustment window, but only if you notice. PriceBack notices for you, so every drop turns into money back in your pocket.

PRICE DROP DETECTION
• Every item on your receipts is checked daily against official prices until its refund window closes.
• When a price drops, you get an alert with the exact amount and the last day to claim it.
• For your Costco haul and your Best Buy electronics: TVs, laptops, headphones and more.

SHOPPING LIST
• Build your list with your Costco's prices and see the estimated total before you go.
• Set quantities, tick items as you shop, share the list, and turn on back in stock alerts.

WAREHOUSE PRICES
• Search by name or item number to see the price at your warehouse.
• Compare nearby warehouses and Business Centres, and see which ones have it in stock.
• Price history: see how a price has moved before you decide.

HIDDEN SAVINGS
• Find savings running in the warehouse that are not in Costco's official flyer, such as clearance and manager markdowns.

DEALS
• This week's savings by category: biggest discount, ending soon, Executive only, or items you bought before.

RECEIPT SCANNER
• Paper, e-receipt, PDF or Costco app screenshot. Every item, price and date is read for you, no typing.
• No signal? Take the photo now and it is read later.

CLAIM ASSISTANT
• Step-by-step instructions for each claim, each store's rules, and your receipt on screen for the counter.
• For online orders, an email ready to send. Done in minutes.

IN THE AISLE
• Price translator: type a price and see what its ending means, even offline.
• Price Checker and price tag scanner (Unlimited): see if it is a good deal.

YOUR SAVINGS
• Receipts, claims, missed drops and yearly spending in one place.
• Choose your alerts, invite friends, vote for the next store. In English and French.

YOUR DATA, YOUR CONTROL
Your receipts are backed up to your account, so they survive a reinstall. Delete your account in the app at any time. We never sell your data.

SUBSCRIPTIONS
PriceBack is free to start with pay-as-you-go credits, and the free plan may show ads. PriceBack Unlimited is an optional auto-renewable subscription for unlimited scans and price drops, with no ads:
• Unlimited Monthly: billed every month.
• Unlimited Annual: billed every year, with the Price-Drop Guarantee (conditions in the app).
The price for your region is shown in the app before you buy. Payment is charged to your Apple Account when you confirm the purchase. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period, and your account is charged for renewal within 24 hours before that. Manage or cancel anytime in your Apple Account settings.

Terms of Use (EULA): https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Terms of Service: https://priceback.ca/terms-of-service
Privacy Policy: https://priceback.ca/privacy-policy
Support: https://priceback.ca/support

PriceBack is independent and is not affiliated with, endorsed by, or sponsored by Costco Wholesale, Best Buy or any other retailer named in this app. Retailer names only identify whose price-adjustment policy applies.
```

## Description, French and French (Canada) (3618 of 4,000)

```
Les prix baissent après vos achats. Récupérez la différence.

Costco et Best Buy remboursent la différence quand un prix baisse pendant leur période d'ajustement de prix, mais seulement si vous le remarquez. PriceBack le remarque pour vous : chaque baisse devient de l'argent dans vos poches.

DÉTECTION DES BAISSES DE PRIX
• Chaque article de vos reçus est vérifié tous les jours selon les prix officiels, jusqu'à la fin de la période de remboursement.
• Dès qu'un prix baisse, une alerte vous donne le montant exact et la date limite pour le réclamer.
• Pour vos achats Costco et vos appareils Best Buy : téléviseurs, ordinateurs portables, écouteurs.

LISTE D'ACHATS
• Préparez votre liste avec les prix de votre Costco et voyez le total estimé avant de partir.
• Quantités, articles cochés en magasin, partage et alertes de retour en stock.

PRIX EN ENTREPÔT
• Cherchez un nom ou un numéro d'article pour voir le prix dans votre entrepôt.
• Comparez les entrepôts proches, les stocks et l'historique des prix.

RABAIS CACHÉS
• Trouvez les rabais en vigueur en entrepôt qui ne sont pas dans la circulaire officielle de Costco, comme les liquidations et les démarques du gérant.

AUBAINES
• Les rabais de la semaine par catégorie : plus gros rabais, fin proche, membres Exécutif ou articles déjà achetés.

LECTEUR DE REÇUS
• Papier, reçu électronique, PDF ou capture de l'application Costco. Articles, prix et date sont lus pour vous.
• Pas de réseau? Prenez la photo, elle sera lue plus tard.

ASSISTANT DE RÉCLAMATION
• Les étapes à suivre pour chaque réclamation, les règles de chaque magasin et votre reçu à l'écran pour le comptoir.
• Pour les commandes en ligne, un courriel prêt à envoyer.

EN RAYON
• Traducteur de prix : ce que veut dire la fin d'un prix, même hors ligne.
• Vérificateur de prix et lecteur d'étiquettes (Illimité) : est-ce une bonne affaire?

VOS ÉCONOMIES
• Reçus, réclamations, baisses manquées et dépenses de l'année au même endroit.
• Choisissez vos alertes, invitez des amis, votez pour le prochain magasin. En français et en anglais.

VOS DONNÉES, VOTRE CONTRÔLE
Vos reçus sont sauvegardés dans votre compte. Supprimez votre compte dans l'application à tout moment. Nous ne vendons jamais vos données.

ABONNEMENTS
PriceBack est gratuit pour commencer, avec des crédits à l'utilisation, et le forfait gratuit peut afficher des publicités. PriceBack Illimité est un abonnement facultatif à renouvellement automatique pour des numérisations et des baisses de prix illimitées, sans publicité :
• Illimité mensuel : facturé chaque mois.
• Illimité annuel : facturé chaque année, avec la Garantie baisse de prix (conditions dans l'application).
Le prix pour votre région est affiché dans l'application avant l'achat. Le paiement est débité de votre compte Apple à la confirmation de l'achat. L'abonnement se renouvelle automatiquement sauf s'il est annulé au moins 24 heures avant la fin de la période en cours, et le renouvellement est facturé dans les 24 heures qui précèdent. Gérez ou annulez à tout moment dans les réglages de votre compte Apple.

Conditions d'utilisation (CLUF) : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Conditions de service : https://priceback.ca/terms-fr
Politique de confidentialité : https://priceback.ca/privacy-fr
Assistance : https://priceback.ca/support-fr

PriceBack est indépendant et n'est ni affilié à Costco Wholesale, à Best Buy ni à aucun autre détaillant nommé dans cette application, ni approuvé ou commandité par eux. Les noms des détaillants servent uniquement à indiquer quelle politique d'ajustement de prix s'applique.
```

## Pictures

Ten screenshots (iPhone 6.9", 1320×2868), one Header (3840×1646) and one Search Results picture (3840×2560), English
and French. French (Canada) and the smaller iPhones use them too. Source, commands and rules:
`Marketing-Plan/app-renders-4.3.0/README.md`.

| # | English | French | Store |
|---|---|---|---|
| 1 | Price dropped? Get the difference back. | Le prix a baissé? Récupérez la différence. | both |
| 2 | A shopping list with your Costco's prices. | Votre liste d'achats, aux prix de votre Costco. | both |
| 3 | Your warehouse's prices, before you drive. | Les prix de votre entrepôt, avant de partir. | both |
| 4 | Hidden savings that aren't in the flyer. | Des rabais cachés, absents de la circulaire. | both |
| 5 | Costco deals this week, biggest first. | Les plus gros rabais Costco de la semaine. | both |
| 6 | Scan a receipt. We read every line. | Numérisez un reçu. On lit chaque ligne. | both |
| 7 | Claim it at the counter, step by step. | Réclamez au comptoir, étape par étape. | Apple only |
| 8 | Best Buy price drops too. | Les baisses de prix de Best Buy aussi. | both |
| 9 | Watch your savings add up. | Regardez vos économies s'accumuler. | Apple only |
| 10 | Everything you get, itemized. | Tout y est, ligne par ligne. | both |

The Header and Search Results pictures say "Prices drop. Get the difference back." / "Les prix baissent. Récupérez la
différence."

## Claim → code (checked on 4.3.0)

| Claim | Where it is |
|---|---|
| Price drop detection: every item checked daily, an alert with the amount and the last day | `backend/jobs/priorityPriceCheck.js`, `backend/jobs/bestBuyPriceRefresh.js`, `backend/priceDropNotifier.js` |
| Shopping list: your warehouse's prices, estimated total, quantities, tick, share, back in stock alert | `src/screens/ShoppingListScreen.js`, `src/services/shoppingListService.js`, `src/components/spaces/RestockBell.js`, `backend/jobs/restockAlerts.js` |
| Warehouse prices: search by name or item number, compare nearby warehouses and Business Centres, stock | `src/screens/WarehousePricesScreen.js`, `src/components/spaces/CompareToggles.js`, `src/components/spaces/WarehouseTypeSwitch.js`, `shared/nearbyStock.js` |
| Price history | `src/screens/WarehousePriceHistoryScreen.js`, `shared/priceHistory.js` |
| Hidden savings: clearance and manager markdowns | the filters "Clearance (.97)" and "Manager markdown (.00 / .88)" (`warehousePrices.saleType.*`), `src/components/spaces/PriceSignalChip.js` |
| Deals: biggest, ending soon, Executive only, bought before | `src/services/dealsService.js` (`DEAL_SORTS`), `deals.quick.*` |
| Receipt scanner: paper, e-receipt, PDF, screenshot; a photo taken offline is read later | `src/screens/ScanScreen.js`, `src/screens/PendingReceiptScanScreen.js` |
| Claim steps, the store's rules, the receipt on screen | `src/screens/DetailScreen.js`, `src/screens/StorePolicyScreen.js` |
| An email ready to send, for online orders | `src/screens/ClaimAssistantScreen.js` (not for a Costco warehouse receipt) |
| Price translator, works offline | `src/screens/PriceTranslatorScreen.js`, `shared/priceSignal.js` |
| Price Checker and price tag scanner: Unlimited only | `src/screens/BarcodeScanScreen.js`, `src/screens/PriceTagScanScreen.js`, `FEATURE_KEYS.BARCODE_SCAN` |
| Claims, missed drops, yearly spending | `src/screens/ReceiptsScreen.js`, `src/services/missedDrops.js`, `src/screens/HomeScreen.js` |
| Choose your alerts, daily summary, monthly recap | `shared/notificationCategories.js`, `src/screens/NotificationsScreen.js` |
| Invite friends, vote for the next store | `src/screens/InviteFriendScreen.js`, `src/screens/StoreVoteScreen.js` |
| Price-Drop Guarantee on the annual plan | `backend/jobs/priceDropGuarantee.js`, `src/screens/GuaranteeScreen.js` |
| The free plan may show ads, Unlimited has none | `src/services/adsService.js` |

### Do not write (checked on 4.3.0)

| Claim | Why not |
|---|---|
| A PDF report | parked: `shared/pricing.config.js` `PARKED_FEATURE_KEYS` |
| Badges, a savings streak | hidden: `src/constants/meLayout.js` `ME_SHOWS_STREAK = false` |
| "Download my data" | the code exists, no row in the app opens it (`src/screens/StoresAndProfileScreens.js`) |
| A free week, "free trial" | not offered in the app: `src/constants/trialChoice.js` `TRIAL_CHOICE_SCREEN_ENABLED = false` |
| Email sync, Gmail import | Gmail shows "Coming soon" in the store builds (`config/profiles/common.js` `gmailSyncEnabled: false`) |
| Earning credits by scanning tags or watching a video | not in the app |
| "Claim deadline alerts" sent by us | the server job is off; the phone's own per-receipt reminders work, so say "claim reminders" |
| Any store other than Costco and Best Buy, "coming soon" | nothing is announced to shoppers on this build |
| "No ads", "no tracking", in a text or inside a picture | false since 4.3.0 |
| A "ready-made script" | there is no script screen: the app shows steps, a checklist and, online, an email |
| A time for getting the money ("claim it in minutes") | cannot be proven; "done in minutes" is only about the email the app prepares |

## History

- 2026-07-11: first description (Costco only, "FREE TO START" pricing paragraph, no legal links). Approved then;
  Apple's automated check did not yet require the Terms link. Kept in git: `2232e1f7:marketing/app-store-description.md`.
- 2026-11 (before 3.6.9): rewritten for Best Buy, Price Checker, Deals, rewarded credits, by a Claude session on
  another account. It dropped the pricing paragraph and has no legal links → 3.6.9 blocked, 2026-11-28.
- 2026-11-28: SUBSCRIPTIONS block + legal links added to EN and FR; promotional text refreshed. Black Friday text with
  the code `BLACK` (20 % off, new subscribers in Canada, to Dec 31) live from 2026-11-28 to 2026-12-31.
- **2026-12-31 (4.3.0):** rewritten. Every feature named in Maxim's order, the shopping list and hidden savings added,
  the ads line added, false claims removed (PDF report, free week, "Download everything", ready-made script). French
  (Canada) has its own keywords. The texts of 4.0 to 4.2.5 are in this file's git history.
