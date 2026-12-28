/**
 * Expo config plugin: keeps Android 15+ from dropping the last word of a text.
 *
 * For apps targeting API 35 or later, TextView breaks lines on the bounds of
 * the glyphs instead of their advance. React Native still measures with the
 * advance, so where glyphs overhang (Devanagari, Bengali, Arabic) the text is
 * drawn wider than its box, wraps, and loses the last word.
 */
const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

const STYLE = "NorboTextView";

module.exports = (config) =>
  withAndroidStyles(config, (cfg) => {
    const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles;

    cfg.modResults = assignStylesValue(cfg.modResults, {
      add: true,
      parent: { name: STYLE, parent: "Widget.AppCompat.TextView" },
      name: "android:useBoundsForWidth",
      value: "false",
    });
    cfg.modResults = assignStylesValue(cfg.modResults, {
      add: true,
      parent: getAppThemeGroup(),
      name: "android:textViewStyle",
      value: `@style/${STYLE}`,
    });

    return cfg;
  });
