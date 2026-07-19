import UserSettings from "../models/UserSettings.js";

const serialize = (s) => ({
  companyName: s.companyName || "",
  theme: s.theme,
  lowStockThreshold: s.lowStockThreshold,
});

export async function getSettings(req, res, next) {
  try {
    let settings = await UserSettings.findOne({ user: req.userId });

    // Safety net: every signup creates a UserSettings doc, but if one
    // somehow doesn't exist yet (e.g. an account created before this existed),
    // create it now instead of erroring.
    if (!settings) {
      settings = await UserSettings.create({ user: req.userId });
    }

    return res.json({ settings: serialize(settings) });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const { companyName, theme, lowStockThreshold } = req.body;

    if (companyName !== undefined && typeof companyName !== "string") {
      return res.status(400).json({ message: "Company name must be text." });
    }
    if (companyName !== undefined && companyName.length > 120) {
      return res.status(400).json({ message: "Company name is too long (max 120 characters)." });
    }
    if (theme !== undefined && !["dark", "light"].includes(theme)) {
      return res.status(400).json({ message: "Theme must be 'dark' or 'light'." });
    }
    if (lowStockThreshold !== undefined) {
      const n = Number(lowStockThreshold);
      if (Number.isNaN(n) || n < 0) {
        return res.status(400).json({ message: "Low stock threshold must be a number of 0 or more." });
      }
    }

    let settings = await UserSettings.findOne({ user: req.userId });
    if (!settings) {
      settings = new UserSettings({ user: req.userId });
    }

    if (companyName !== undefined) settings.companyName = companyName.trim();
    if (theme !== undefined) settings.theme = theme;
    if (lowStockThreshold !== undefined) settings.lowStockThreshold = Number(lowStockThreshold);

    await settings.save();

    return res.json({ settings: serialize(settings) });
  } catch (err) {
    next(err);
  }
}
