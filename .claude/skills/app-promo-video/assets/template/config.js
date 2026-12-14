// All content of the promo video. Paths are relative to promo.html (file:/// URLs also work).
window.PROMO = {
  brand: { name: "Acme", icon: "assets/icon.png" },   // square icon, 512 px or larger

  // Optional. Use the font files of the app so the video matches the product. A missing key = system font.
  fonts: {
    // display: "assets/fonts/Display-Regular.ttf",   // headlines + brand name
    // accent: "assets/fonts/Accent-Italic.ttf",      // accent words in headlines
    // body: "assets/fonts/Body-Medium.ttf",
    // bodyBold: "assets/fonts/Body-SemiBold.ttf",
  },

  // Take these from the theme file of the app.
  colors: {
    primary: "#2F4FDD",          // intro, outro, and onPrimary scenes
    light: "#F5F6FA",            // background of the other scenes
    ink: "#14161F",              // headline on light
    accent: "#2F4FDD",           // eyebrow + accent words on light
    muted: "#5A6072",            // body text on light
    onPrimaryMuted: "#D5DCFA",   // body text on primary
    onPrimaryAccent: "#BFD0FF",  // accent words on primary
  },

  // Headline = [[text, accent], ...]. accent 1 = accent font and colour.
  intro: {
    h: [["One line that says", 0], ["what it is,", 1], ["and who it is for.", 0]],
    sub: "One sentence of support. Describe the result for the user.",
    pills: ["Three short", "proof points", "go here"],
  },

  // One scene = one feature = one screenshot. 5 to 7 scenes fit below 30 s.
  // Scenes with onPrimary: true must come first.
  //   crop    fraction of the image hidden at the top (0 to 1). Use it to hide a headline baked into a store screenshot.
  //   cut     fraction where the image ends. Use it to hide something below that point.
  //   raw     true for a plain device screenshot: the template draws a phone body around it.
  //   textTop px from the top for the text block (default 215).
  //   strikes labels that pop in and get a strike-through ("what this app is not").
  scenes: [
    { img: "assets/shots/01.png", onPrimary: true, raw: true, eyebrow: "FEATURE ONE",
      h: [["What the user", 0], ["can do", 1]],
      sub: "One or two short sentences. Plain words." },
    { img: "assets/shots/02.png", raw: true, eyebrow: "FEATURE TWO",
      h: [["Second", 0], ["benefit", 1]],
      sub: "One or two short sentences.",
      strikes: ["No ads", "No tracking"] },
  ],

  outro: {
    tagline: "The same promise as the intro,<br>in two short lines.",
    // Official badge artwork only, unmodified. Leave empty if a store listing is not live.
    badges: [],                  // e.g. ["assets/badges/app-store.svg", "assets/badges/google-play.png"]
    cta: "Download Acme",        // shown only when badges is empty
  },

  // Seconds. Total = intro + scenes * scene + outro - overlap * (scenes + 1).
  timing: { intro: 3.4, scene: 3.4, outro: 3.8, overlap: 0.4 },
};
