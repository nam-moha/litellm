import i18next from "i18next";
import { describe, expect, it } from "vitest";

import { LOCALES, type Messages } from "../languages";
import en from "./en.json";
import vi from "./vi.json";

const entries = (messages: Messages, prefix = ""): readonly (readonly [string, string])[] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value] as const] : entries(value, `${prefix}${key}.`),
  );

const markers = (value: string) =>
  [/\{\{[^}]+\}\}/g, /<\/?[\w-]+[^>]*>/g, /\$t\([^)]+\)/g, /https?:\/\/[\w][^\s<>"\]}()“”]+/g].map((pattern) =>
    (value.match(pattern) ?? []).sort(),
  );

describe("vi locale", () => {
  it("only uses English keys and keeps their placeholders, tags, references, and URLs", () => {
    const english = new Map(entries(en));
    const incompatible = entries(vi).filter(([key, value]) => {
      const source = english.get(key);
      return (
        source === undefined ||
        value.trim() === "" ||
        JSON.stringify(markers(value)) !== JSON.stringify(markers(source))
      );
    });
    expect(incompatible).toEqual([]);
  });

  it("loads through the language registry and uses the single Vietnamese plural form", async () => {
    const messages = await LOCALES.get("vi")?.();
    const instance = i18next.createInstance();
    await instance.init({
      lng: "vi",
      fallbackLng: "en",
      resources: { en: { translation: en }, vi: { translation: messages ?? {} } },
    });
    expect(instance.t("shell.sidebarAccountMenu.language.label")).toBe("Ngôn ngữ");
    expect(instance.t("vectorStores.table.files.count", { count: 1 })).toBe("1 file");
  });
});
