# PriceBack reels: prompt to continue in a new session (2026-12-02, 21:00 ET)

Copy everything in the block below into a new session.

---

```
Continue the PriceBack Instagram reel production (Higgsfield Seedance 2.5) from where the last session stopped.

READ FIRST, IN THIS ORDER (repo maxim-lucas/Priceback-Documentations, branch docs/app-renders-4.0.2):
1. Marketing-Plan/Higgsfield_OneShot_Reel_Guide.md: how to generate a complete reel in ONE take (settings, first presenters, script length, verbatim prompt blocks, never-list, pre-submit checklist).
2. Marketing-Plan/Reel_Hook_Guidelines.md: all of Maxim's rules; §0 is the 10-point delivery audit, §2a the presenters.
3. Marketing-Plan/Reel_Session_Handoff.md (this file): status, tooling, open items.

STANDING RULES (Maxim):
- One reel at a time. Full audit before sending each one: 1 fps contact sheets plus the transcript checked against the script, then the 10 points in §0.
- No jump cuts inside a take. Trim only the silent head and tail. Dead air is prevented at GENERATION, never cut out in the edit.
  - Script length: 70-80 words for 30 s, or duration = words / 2.8 + 2 s.
  - Any silent stretch over 2 s that is a stare is NOTED, never a reject: nothing is ever rejected or discarded (Maxim 2026-12-02 23:06). Every take is saved to Remaining\\1_raw_takes_for_review and sent raw with the notes; Maxim decides.
  - Receipts: only the B&W reference 947a9403 and "BLACK ink only" in the prompt. A take with a wrong logo or receipt colour is kept; if approved, regenerate it with the B&W references.
- New generations use ONLY the first approved presenters:
  - cdc4e6b9-b3f2-448b-9a09-bbb7d58735d3 (brunette with bangs)
  - 42f5b410-85fc-4581-9b92-44b531ae2767 (long blonde)
  - c465260f-0479-4181-8982-7be7c9ce238a (brunette)
  - 090d8a81-827c-4568-b7cb-dfa581bc1ea3 (wavy blonde)
- Data and story:
  - Use real Ontario savings data: Supabase prod xjfrlzwonyaorwktnkpj, schema priceback, province_id 9.
  - Vary the "days later" timing; never "the next day".
  - Mix settings: Costco aisle, home, car.
- Speech: every presenter says "Price-Back". Canadian English. FR-Québec subtitles.
- Nothing on screen that shouldn't be there:
  - no signs, no garbled text or logos, no product box or big logo held to the camera;
  - no receipt facing the camera, no checkout desk, no cash;
  - no cart moving by itself; no children anywhere.
- NO PHONES as the product in new generations (they are sold through the wireless kiosk and not tracked). Tablets, TVs and other electronics are fine. Existing phone reels (1402, 802) are KEPT.
- Overlays:
  - No payoff text in the first ~3 s.
  - The notification and claim cards appear when she says the amount, never on her face.
  - The end card dissolves in after her last word and smile.
- Process:
  - Deliver one version first. Never zip unless Maxim asks.
  - Never remove a delivered video.
  - Higgsfield: use_unlim:true only, never credits; if Unlimited is refused, stop and tell Maxim. Unlimited ends 2026-12-04 01:01 UTC.
  - Never upload Maxim's real receipt or member number.
- Deliver each reel as a Higgsfield cloudfront link with a short audit note.

TOOLING (Higgsfield sandbox, /home/user/pb/v4; the workspace persists 24 h after last use):
- Edit one reel:
  1. Download raw_X.mp4.
  2. Write the spec: python3 mkspec.py "spec('X','<renderkey>',(notif_at,dur),(card_at,dur),('slideDown','pop'))" (times in raw seconds).
  3. Run bash runc.sh X (in the background; at most 2 jobs at once).
  4. Run python3 audit.py X, then view /tmp/aud_X_1.jpg and /tmp/aud_X_2.jpg.
  5. Upload: media_upload, save the upload URL to upX.url, run bash put.sh X, then media_confirm.
- runc.sh = trimonly.py (continuous take) -> prep_video.py (whisper, FR subs) -> placecards.py -> higgsedit build.
- placecards.py does the following automatically:
  - places cards off the face;
  - lengthens any subtitle shorter than 0.8 s;
  - balances line breaks so a number stays with its $;
  - sets endAt to last word + 0.7 s.
- audit.py prints SHORT SUBS and SILENT GAPS >2s.
- Never use tighten.py or runt.sh (retired: they cut pauses).
- App card renders: /home/claude/render-harness (pd(...) in src/data.js plus NOW times in render.py), pushed to Marketing-Plan/app-renders-4.0.2/ads/wave2/, then fixnotif.py for the rgba notification.
- Run log: /home/claude/dl/v4_plan.md. If that path is gone, start a new log.

STATUS AT HANDOFF:
- Delivered and approved (zip A, MANIFEST.csv has every link): 401, 404, 426-428, 431, 434, 435, 437, 501, 503, 601-603, 605, 701-704, 801, 802, 804, 1001-1005, 1007, 1008, 1102, 1201-1205, 1301-1304, 1401-1403.
  - 12xx-14xx are the continuous versions. 1001-1102 are the untightened versions.
- Not approved yet (zip B, with notes; renamed on D: to Remaining\\1_raw_takes_for_review and 2_earlier_edits_for_review): rejected raw takes, plus the edits Maxim rejected (403, 406, 415, all the "tightened" edits).
  - Most recent rejects: 1501, 1502, 1601, 1602, 1701, all for dead air, because their scripts were 36-47 words.
- Generations still queued at Higgsfield ("waiting" for 5+ hours at handoff). Their scripts are 31-40 words, so expect dead air: audit strictly. Each line is job id / product / render key:
  - 1702 48d6a9a4-19e7-456d-95ca-ea1cc65091a9 / Mac mini small business / mini17
  - 1703 376c92d4-a426-431f-a564-932545233d93 / first-apartment TV / tv17
  - 1801 d49f8560-9031-49f3-a362-ac5f3f5dc9dd / Dyson Clean+Wash / floor18
  - 1802 a516ff23-a482-461e-9fab-6dcb012a1f36 / sourdough steel table / table18
  - 1901 44755ced-1a1b-4cf8-b33e-07e9f9dac229 / Ninja espresso / espresso19
  - 1902 e5f0d6fb-40c4-4f07-931e-ed36aac01145 / Fanttik jump starter / jump19
- Open question to Maxim: should new reels be written to the one-shot guide (70-80 words, first presenters, no phones), 2 at a time, while the queue drains?

SAVING (Maxim, 2026-12-02 22:06): everything goes to D:\PriceBack_Reels on the linked PC "sandra-laptop" (connect it with Add folder if missing), in Approved\ and Remaining\.
- The PC and the workspace cannot download from the Higgsfield file host, so D:\PriceBack_Reels\links.csv lists every video and Download_All_Reels.bat downloads it (it skips what it already has).
- After each delivery, add a line to links.csv (folder,kind,name,url; kind = file for an mp4, zip for a zip part) and commit it to D: again. Also copy the updated docs into D:\PriceBack_Reels\Docs.
- Keep generating until the session limit (Maxim 22:07), always saving before.

WAVE 20/21 (written to the one-shot guide):
- 2001: office chair $40, job c2d9e244-2788-4ca6-a5ba-95deb13d8510, render key chair20.
- 2002: space heater $30, job 9fdccc5f-7612-437a-b3e6-dc8e8a4a6965, render key heater20.
- 2101: self-care cream + masks $40, render key selfcare21, 2-row card. wave21.json is ready; submit it when slots free (8 active max).
- 2102: robe + lit wreath $25, render key cozy21, 2-row card. Also in wave21.json.

WAVES 21/22 (Maxim 22:17-22:26: biggest savings, no dates, end card v2 = endcard2.js, NEW requests only real drops >= $70; finish what is already running):
- Running: 2101 missed $600 TV (job 9fa28d9e-060f-4db5-b41e-89f16cf5fe64), 2102 Dyson V15 $300 + free week + free warehouse savings (job e650f866-d393-47a3-be9a-4c15196fde27), plus 2001, 2002, 1801, 1802, 1901, 1902.
- Ready to submit when slots free: wave22.json = 2201 Samsung S90H OLED $500 (Costco aisle) + 2202 diamond hoops $300 (bedroom); wave21b.json = 2103 Best Buy Samsung 85 $851 (post only once Best Buy is enabled for shoppers).
- End cards v2 are ready: end_2001, end_2101, end_2102, end_2103, end_2201, end_2202. For 2002, make a notification-only v2 card, because its to-claim card shows a "Claim by" date.

EDIT RULE (Maxim 22:37): send takes RAW after the audit (the Higgsfield result link). After Maxim approves one, run `bash runr.sh <idx> <notif_key> <trigger_word>`. That adds the real notification (alpha, off her face, when she says the amount), the FR subs and the end card v2: no zoom, no claim card, no trim (Maxim 22:50). runc.sh / prep_video.py (which zooms) are not used for new reels. On D:, raw takes awaiting review go in Remaining\Raw_for_review; approved edits go in Approved\1_final_edits.

FIRST STEPS:
1. Poll the 6 queued jobs.
2. Process each completed one with the pipeline above, one at a time, with the full audit.
3. Check whether Maxim has answered the open question before writing new generations.
```
