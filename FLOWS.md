# TTP site checks

- Decorative pass: Only background paint on selected sections changes. At desktop and mobile widths, page text, links, media, section and footer geometry and spacing must match the pre-edit site.

- Home: About, TTP Programs, Successful Stories, Future Stars and Contact reach their sections. The mobile menu opens and closes.
- Programs: Technical, Tactical and Physical cards open their pages with media; play controls start their videos.
- Camps: The three homepage cards contain no images and preserve their order on desktop and phones. The 2025 and 2025–26 cards open the camp details. The off-season gallery has only the strength video and indoor-training reel, both with native controls. The 2026–2027 card still opens the Coming soon section.
- Winter camp media: The uploaded reel replaces the sprint photo and plays with native controls. The existing pitch-training video and footwork photo remain, with no caption overlay on the photo.
- Home media and contact: About, Future Stars and parent play buttons work; enquiry links still point to WhatsApp.
- Future Stars: The uncropped team photo appears first, followed by the playable Foundations video and the newly uploaded Future Stars reel. The former Youth Squad Session card is absent.
- Parent testimonials: All three caption boxes say TTP parent without program labels. The third box quotes the woman in the supplied TTP Camp clip. Click Play on desktop and mobile; the third video starts unmuted and its overlays clear. Its original audio and full portrait frame are preserved.
- Testimonial carousel: Observe a slow right-to-left loop across a rollover on desktop and mobile. Hover, focus, touch, play a video, or press Pause scrolling to stop motion. Check native pause, mute and resume controls, then leave the carousel to let it continue. Reduced motion keeps the static layout.
- Instagram: Click the homepage profile icon or handle, the Follow or Message buttons, or the Instagram footer icon on any page. Each opens a new tab to the exact TTP profile URL supplied by the user, including the query string.

## Carousel update (Nov 29)
- Home About: text only, no video. Home Training (#training): step carousel Technical -> Tactical -> Physical -> Technical (auto ~5s), arrows, dots, swipe.
- Program pages (technical/tactical/physical), Events (Winter, Off-Season Clinic), Future Stars, Parents: marquee carousels (30px/s), arrows, drag/swipe, Pause/Resume scrolling.
- Videos in carousels autoplay muted when visible, pause when hidden; speaker button toggles sound.
- Successful Stories removed (nav, menu, footer). WhatsApp removed everywhere; contact = Instagram only.
- Parents: only parent-2 and parent-3 remain.

## Membership (Dec 3)
- Pop-up: appears ~15s after load on any page; close X / "No thanks" snoozes 30 days; not repeated within 3 days of showing; never after sign-up. Page stays usable (non-modal corner card / mobile bottom card).
- Homepage #membership section sits right after Parents. Both forms: validate, disable while sending, dedupe, honeypot, confirmation message.
- Delivery: ENDPOINT in assets/js/membership.js must be set to the form-service URL (empty = shows "not available yet", never fake success).
