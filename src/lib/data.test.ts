import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyData,
  addVersion,
  dayBlocks,
  parseBackup,
  backupText,
  validDate,
} from "./data.ts";
const block = { id: "one", title: "Prueba", time: "09:00", days: [1] };
test("las versiones respetan fechas anteriores y días de repetición", () => {
  let data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  data = addVersion(
    data,
    "2027-01-11",
    [{ ...block, title: "Nueva" }],
    "2027-01-01",
  );
  assert.equal(dayBlocks(data, "2027-01-04")[0]?.title, "Prueba");
  assert.equal(dayBlocks(data, "2027-01-11")[0]?.title, "Nueva");
  assert.deepEqual(dayBlocks(data, "2027-01-05"), []);
  assert.throws(() => addVersion(data, "2027-01-04", [], "2027-01-01"));
  assert.throws(() => addVersion(data, "2026-12-31", [], "2027-01-01"));
});
test("un día libre conserva la plantilla y otros días", () => {
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  data.overrides.push({ date: "2027-01-04", blocks: [] });
  assert.deepEqual(dayBlocks(data, "2027-01-04"), []);
  assert.equal(dayBlocks(data, "2027-01-11").length, 1);
  assert.equal(data.versions[0].blocks.length, 1);
});
test("respaldo de ida y vuelta y rechazo de estructura desconocida", () => {
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  assert.deepEqual(parseBackup(backupText(data)), data);
  assert.throws(() => parseBackup("{"));
  assert.throws(() =>
    parseBackup(backupText(data).replace('"version": 1', '"version": 2')),
  );
  assert.throws(() => parseBackup(backupText(data).replace("09:00", "25:00")));
  assert.throws(() =>
    parseBackup(backupText(data).replace("2027-01-04", "2027-02-30")),
  );
  assert.equal(validDate("2027-02-29"), false);
  assert.equal(validDate("2028-02-29"), true);
});
