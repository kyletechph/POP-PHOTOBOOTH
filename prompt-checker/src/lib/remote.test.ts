import { describe, expect, it } from "vitest";
import { DEFAULT_CHECKLISTS } from "../config/checklists";
import { applyPublished, toPublished } from "./remote";

describe("applyPublished", () => {
  it("round-trips the defaults, keeping patterns", () => {
    const out = applyPublished(JSON.parse(JSON.stringify(toPublished(DEFAULT_CHECKLISTS))));
    expect(out).toEqual(DEFAULT_CHECKLISTS);
  });
  it("applies edited labels and weights", () => {
    const data = toPublished(DEFAULT_CHECKLISTS);
    data.coding[0] = { ...data.coding[0], label: "Aim", weight: 30 };
    data.coding[4] = { ...data.coding[4], weight: 10 };
    const items = applyPublished(data)[0].items;
    expect([items[0].label, items[0].weight, items[4].weight]).toEqual(["Aim", 30, 10]);
  });
  it("keeps a field's defaults when its weights don't total 100", () => {
    const data = toPublished(DEFAULT_CHECKLISTS);
    data.coding[0] = { ...data.coding[0], weight: 90 };
    expect(applyPublished(data)[0]).toEqual(DEFAULT_CHECKLISTS[0]);
  });
  it.each([null, "x", 5, {}, { coding: "no" }, { coding: [null] }])("survives bad data: %j", (bad) => {
    expect(applyPublished(bad)).toEqual(DEFAULT_CHECKLISTS);
  });
});
