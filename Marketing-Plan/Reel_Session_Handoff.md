# PriceBack reels: prompt to continue in a new session (updated 2026-12-03, 02:30 ET)

Copy everything in the block below into a new session.

---

```
Continue the PriceBack Instagram reel production (Higgsfield Seedance 2.5) from where the last session stopped.

READ FIRST, IN THIS ORDER (repo maxim-lucas/Priceback-Documentations, branch docs/reels-continued; copies in D:\PriceBack_Reels\Docs):
1. Marketing-Plan/Higgsfield_OneShot_Reel_Guide.md: one complete reel in ONE take (settings, presenters, 70-80 word scripts, verbatim prompt blocks A-E, never-list, checklist).
2. Marketing-Plan/Reel_Hook_Guidelines.md: all of Maxim's rules. Read §0b (content direction, items 1-15) closely.
3. This file, then the run log D:\PriceBack_Reels\Docs\Run_Log_v4_plan.md (newest entries at the bottom).

MAXIM'S CURRENT RULES (newest win):
- NEVER reject or discard a take (2026-12-02 23:06). Audit every finished take for NOTES only (silences > 2 s, missing/repeated line, receipt colour, logo spelling, checkout lane, selfie vs third person, face, product brand), send the RAW Higgsfield link with the notes, and list it in links.csv under Remaining\1_raw_takes_for_review. Maxim decides.
- After Maxim approves a take, the ONLY edit is: the real notification (clean alpha cutout, when she says the amount, never over the face), FR-Québec subtitles (max 2 lines on screen), end card v2. No zoom, no trim, no claim card, no hook card. Tool: bash runr.sh <idx> <notif_key> <word[@N]> (exact word match; "six@2" = second "six").
- The face AND the person stay visible (0b.14). Seated waist-up presenters: subtitles and notification in the bottom band only (see PB_804 re-edit, edit/804f).
- New reels: only real Ontario drops >= $70 (Supabase prod xjfrlzwonyaorwktnkpj, schema priceback, province_id 9, savings table), biggest first, still valid when posted, NO calendar dates in the script (relative only: "two weeks later"). Vary scenarios: missed drop, what is free, gifts, family, 401 concept (home -> Costco cart -> receipt -> membership desk). Best Buy is enabled=false: Best Buy reels are not postable yet.
- What is free (for scripts): the warehouse savings finder is free and live; price-drop alerts are free to try for 1 week unlimited, or about $5 of drops (75 credits) with no time limit.
- Presenters, rotated: cdc4e6b9-b3f2-448b-9a09-bbb7d58735d3, 42f5b410-85fc-4581-9b92-44b531ae2767, c465260f-0479-4181-8982-7be7c9ce238a, 090d8a81-827c-4568-b7cb-dfa581bc1ea3.
- No phones as the product. Receipts ALWAYS black and white. Store scenes: pass ONLY the presenter + the B&W receipt 947a9403-aae7-4e67-8b46-fb3b86c91fe3, NOT the colour logo ref (it gets copied onto the receipt) - proven by 2504 (0b.15).
- Higgsfield: use_unlim:true only, never credits; if Unlimited is refused, stop and tell Maxim. UNLIMITED ENDS 2026-12-04 01:01 UTC (Dec 3, 20:01 Toronto). Max 8 active jobs.
- Save everything to D:\PriceBack_Reels (PC "sandra-laptop", connected folder): links.csv (folder,kind,name,url) + Download_All_Reels.bat; docs + run log in Docs\. Docs also on the docs branch. Never zip unless asked. One version first. Never upload Maxim's real receipt or member number.

TOOLING (Higgsfield sandbox /home/user/pb/v4, kept 24 h after last use; sandbox sleeps < 45 s; never '&' or pkill -f in sandbox):
- Write a wave: copy mkwave25c.py (store scene, B&W receipt only) or mkwave25.py (home scene). Submit with generate_video_batch {"ref":"sandbox:/home/user/pb/v4/<wave>.json#/requests"}.
- Audit: curl raw to raw_X.mp4; python3 tr_v4.py X raw_X.mp4; python3 rawaudit.py X (gaps, diffs, contact sheets). "Thanks for watching" or a repeated script at the end is a Whisper artefact when the audio there is silent (check with ffmpeg volumedetect).
- Finish an approved take: bash runr.sh X <notif_key> <word[@N]> -> edit/Xr/renders/PB_X_raw_edit.mp4; audit 1 fps sheet; media_upload + curl PUT (-H 'If-None-Match: *') + media_confirm; add to links.csv Approved\1_final_edits (raw -> Approved\2_raw_source_takes).
- Notification renders (notif_<key>_rgba.png) and end cards (end_X.png, endcard2.js) exist for: 2101 tv2, 2102 dyson21, 2201 s90h22, 2202 hoops22, 2103 bbtv, 2301 robot23, 2302 sonos23. Takes 2401-2504 need a harness render first (/home/claude/render-harness: pd(...) in src/data.js + NOW times in render.py, push to Marketing-Plan/app-renders-4.0.2/ads/wave2/, fixnotif.py) and an end card (endcard2.js).

STATUS AT HANDOFF (2026-12-03 07:30 UTC):
- Finals delivered (Approved\1_final_edits): 2001 chair, 2002 heater, 2101 missed $600 TV, 2102 Dyson V15 $300, PB_804 grandma tablet (face-clear re-edit), plus all earlier approved reels.
- Raw takes waiting for Maxim (all in Remaining\1_raw_takes_for_review, notes in the run log):
  2201 OLED $500 aisle; 2202 diamond hoops $300; 2103 Best Buy $851 (not postable); 2301 robot vacuum $200 (colour receipt, misspelled logo, checkout lane -> regenerate with B&W ref if approved); 2302 Sonos $330 (colour receipt, checkout lane 29, third-person store shot);
  2401 laptop $400 401-concept; 2402 tablet $280 what-is-free; 2403 TCL TV $400 husband; 2404 espresso redo $130 (Maxim liked the idea); 2501 drone gift $600; 2502 school laptop $300; 2503 parents' TV $250; 2504 laptop $250 (B&W receipt TEST: receipt truly B&W, selfie all the way, desk still has a small terminal + price sign).
- 1901 + 1902: Maxim said "very bad, a lot of silence" (kept, never deleted).
- Wave 26 (mkwave26.py) FINISHED 09:05 UTC, raw sent for review (if D:\\PriceBack_Reels\\links.csv lacks 2601-2604, append the 4 lines at the end of Reel_Run_Log_v4.md):
  2601 Insta360 360 camera $150 ski trip (42f5b410) 36133fd9-8920-4922-af97-1e3c5069f03e;
  2602 Ninja Slushi $100 kids (c465260f) 25f758ab-c1ac-4432-8741-10a7e0eb0e52;
  2603 Shark cordless vacuum $100, store scene with the B&W-only method (090d8a81) 99ffae88-5d7a-4544-8ffd-de2cc256448c;
  2604 MSI gaming monitor $100 boyfriend gift (cdc4e6b9) 9333bdd1-2aae-4c4a-84a3-0a16cef0569c.
  Poll them with jobs_wait, audit for notes, send raw, add to links.csv.

FIRST STEPS:
1. Read the docs above and the end of the run log.
2. Ask nothing; check for Maxim's verdicts in the chat on the takes above. Finish approved ones with runr.sh (one at a time, audit each).
3. Fill the queue (8 max) with new reels before Unlimited ends (Dec 4 01:01 UTC), store scenes with the B&W-only reference method.
```
