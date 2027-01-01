# App Store screenshots (iPhone 6.9", 1320x2868)

- `source/screenshots.html` is the single source for every slide and both languages. `?lang=en|fr&n=1..10`.
- `en/` holds the 10 English PNGs. `fr/` holds the 10 French PNGs.
- Render (Chrome headless): `chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1320,2868 --screenshot=out.png "file:///.../screenshots.html?lang=en&n=1"`
- Upload in filename order (01 to 10) to App Store Connect, iPhone 6.9" slot. Apple scales it to smaller iPhones.
- Mock data is invented. Screens are illustrative, not captures. No Costco logo, no free-period wording, no guaranteed-refund claims.
- Slide 10 carries the "independent app, not affiliated with Costco" line.

> **Replaced on 2026-12-31 by `../app-renders-4.3.0/`** (drawn by the app's own components). This set stays on the
> public App Store page until Maxim publishes 4.3.0. Do not upload it again: slide 10 said "no tracking" and "coming
> soon", which 4.3.0 makes false (the source was corrected, the pictures here were not redrawn).
>
> This folder is the set published before 4.0.2.
