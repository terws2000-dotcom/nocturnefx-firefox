// NocturneFX — Custom Firefox Profile Preferences
// Enable userChrome.css and userContent.css
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);

// Dark mode & compact density
user_pref("browser.uidensity", 1);
user_pref("layout.css.prefers-color-scheme.content-override", 0);
user_pref("ui.systemUsesDarkTheme", 1);

// Clean Firefox experience (disable sponsored tiles, Pocket, onboarding clutter)
user_pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
user_pref("browser.newtabpage.activity-stream.showSponsored", false);
user_pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
user_pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("browser.aboutwelcome.enabled", false);

// Smooth scrolling & GPU rendering
user_pref("general.smoothScroll", true);
user_pref("gfx.webrender.all", true);
