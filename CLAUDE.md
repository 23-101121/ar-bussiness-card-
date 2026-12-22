# Ganna Fares — AR business card (mobile)

Third project, next to the website (`Desktop/porftoliofinal`) and the VR
portfolio (`Desktop/gannafares-vr`). Started 2026-12-21; Ganna said "yes lets
start it" to the plan below, first version built the same day.

## The assignment (university, 30 marks)
B. Interactive AR Business Card
- Professional business card design.
- AR experience triggered by scanning the business card.
- Display interactive digital content such as 3D objects, animations, or
  personal branding elements.
- Include personal information and professional identity.

## Approach (agreed)
- **Web AR, no app install:** Vite + three.js + MindAR image tracking.
  The phone's browser opens a link (or the QR on the card), the camera
  starts, and pointing it at the printed card makes the AR content appear
  on top of it. Works on Android Chrome and iPhone Safari. Needs https, so
  the dev server uses the same basic-ssl setup as the VR project.
  (WebXR image tracking only works behind a Chrome flag; 8th Wall is gone;
  so MindAR is the practical choice.)
- **The card (print design):** 85 × 55 mm, front + back, in her brand:
  dark warm bg #13110f, cream text, orange/pink accent, Anton headlines,
  Playfair Display italic, Inter body (same as the website). The AR target
  side needs enough detail to track well (a plain dark card tracks badly):
  e.g. a collage/strip of her real project screens or a textured pattern.
  Export print-ready PDF (with 3 mm bleed) + the PNG used as the AR target.
- **AR content ideas** (choose with Ganna):
  - her name/logo rises out of the card as 3D text with the
    "ONE designer." line, like the website and VR intros;
  - a fan/carousel of her real project covers floats above the card
    (from Supabase, read-only, anon key only), tap one → its page on
    gannafares.com or its walkthrough video;
  - buttons in AR: Portfolio, VR portfolio, LinkedIn, Behance, Instagram,
    Save contact (vCard download), Email;
  - a small 3D device (phone/laptop) showing a project, reusing the idea
    of the VR "Hold it" devices;
  - entrance animations + a soft sound, a tap-to-replay.
- **Fallback page** when the camera is refused or there's no card: the same
  card shown in 3D on screen, so it can still be shown/marked.

## Personal data
Only from the website: `porftoliofinal/src/data/resume.js` (PERSON: name,
roles, location, linkedin, behance, instagram, website). Never invent facts.
The email in there is private: only put it on the card/vCard if Ganna says so.

## Rules (same as the other projects)
- Explain in plain words; when Ganna says "think first", don't change files.
- Commit or push only when asked; never add a Claude co-author line.
- Only the public anon Supabase key in frontend code (copy VITE_ values from
  the VR project's .env; never the secret key).
- Keep the folder lean. Stop only processes you started.
- Design dislikes: decorative shapes, things moving over text, dimming on hover.

## What's built (2026-12-21)
- `npm start` → https://localhost:5200 (phone on the same Wi-Fi: https://<PC IP>:5200,
  accept the certificate warning). Vite 5 + three **0.160** (MindAR's three add-on
  imports `sRGBEncoding`, removed in later three) + mind-ar 1.2.5 (installed with
  --ignore-scripts: its `canvas` dependency is only for Node).
- `card/` = the business card page (real size in mm, 3 mm bleed). `?side=front|back`
  shows one side. Front = name, roles + QR on the LEFT (left-aligned), tilted wall of her
  real project covers (Supabase) on the RIGHT; AR name plate is on the left, laptop right;
  roles + QR to AR_URL (https://ar.gannafares.com, in src/data.js). Back = "DIFFERENT
  SCREENS. ONE designer." + links + Cairo, Egypt. Links only (no email/phone).
- `print/` = card-front.png / card-back.png (300 dpi with bleed) + card-print.pdf.
- AR targets: `tools/target-*.png` (card cropped to trim size) → `tools/compile.html`
  (MindAR Compiler in the browser) → `public/targets.mind` (target 0 front, 1 back).
  Re-run after any card design change. Front tracks better (more detail).
- `src/main.js`: start screen → MindAR (lazy-loaded) → content on found (chime +
  vibrate, replays if lost > 4 s); tap = raycast; project sheet (open page / watch
  walkthrough video); "Save contact" downloads public/ganna-fares.vcf; "See it in 3D"
  (or `?3d`) = same content on a 3D card with OrbitControls, no camera.
- `src/content.js`: card units (width 1, height 0.647, z out of the card): orange edge
  trace, name plate lifting (with a shadow that hides the printed name), 3D laptop
  (src/device.js, same as VR) opening and cycling project screens, 5 project tiles
  fanned above the card (tap → sheet), 6 buttons under the card.
- Tested headless with a fake camera video of the card (found in ~4 s, tap works).
- vr.gannafares.com / ar.gannafares.com are assumed addresses: change in data.js,
  card QR (re-render + re-compile) and the vcf if Ganna deploys elsewhere.
- 2026-12-22: public/targets.mind recompiled from the current card (scan text under the QR); fake-camera test finds it in ~4 s. public/.htaccess forces https (camera needs it). Repo: https://github.com/23-101121/ar-bussiness-card-.git
