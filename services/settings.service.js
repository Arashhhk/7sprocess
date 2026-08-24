import { settingsRepository } from "@/repositories/settings.repository";

export const settingsService = {
  async get() {
    return settingsRepository.getSingleton();
  },

  async update(data) {
    return settingsRepository.update(data);
  },
};
