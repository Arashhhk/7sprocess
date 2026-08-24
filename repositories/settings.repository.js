import { Settings } from "@/models/Settings";

export const settingsRepository = {
  async getSingleton() {
    let settings = await Settings.findOne({ key: "global" }).exec();
    if (!settings) {
      settings = await Settings.create({ key: "global" });
    }
    return settings;
  },

  /** Same as getSingleton, but includes the normally-hidden Order Screen password hash. */
  async getSingletonWithOrderScreenHash() {
    let settings = await Settings.findOne({ key: "global" }).select("+orderScreenPasswordHash").exec();
    if (!settings) {
      settings = await Settings.create({ key: "global" });
    }
    return settings;
  },

  async update(update) {
    return Settings.findOneAndUpdate({ key: "global" }, update, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }).exec();
  },
};
