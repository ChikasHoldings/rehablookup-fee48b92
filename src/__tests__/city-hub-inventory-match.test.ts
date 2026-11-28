/**
 * City hub crawler pages list the facilities in their city.
 *
 * Hub slugs carry a state suffix where a city name repeats across states
 * (`madison-al`, `aurora-co`) or differ from the name (`coeur-d-alene`).
 * Keying the page by its slug found nothing for those hubs, so crawlers saw an
 * empty page while visitors saw the listings. The injector now keys the page
 * by the hub's own city name (locationSeoData), falling back to the slug.
 */
import { describe, expect, it } from "vitest";
import { groupByStateCity } from "../../scripts/_facility-data.mjs";
import { hubMatches } from "../../scripts/inject-city-facility-inventory.mjs";

const facility = (id: string, city: string, state: string) => ({ id, name: `Facility ${id}`, slug: `facility-${id}`, city, state });

describe("city hub inventory matching", () => {
  const byCity = groupByStateCity([
    facility("1", "Madison", "Alabama"),
    facility("2", "Madison", "Wisconsin"),
    facility("3", "Aurora", "Colorado"),
    facility("4", "Coeur d'Alene", "Idaho"),
    facility("5", "Houston", "TX"),
  ]);

  it("finds the city for a state-suffixed hub slug, and only that state's", () => {
    expect(hubMatches(byCity, "alabama", "madison-al").map((f: { id: string }) => f.id)).toEqual(["1"]);
    expect(hubMatches(byCity, "colorado", "aurora-co").map((f: { id: string }) => f.id)).toEqual(["3"]);
  });

  it("finds a city whose name has punctuation", () => {
    expect(hubMatches(byCity, "idaho", "coeur-d-alene").map((f: { id: string }) => f.id)).toEqual(["4"]);
  });

  it("keeps matching plain hub slugs as before", () => {
    expect(hubMatches(byCity, "texas", "houston").map((f: { id: string }) => f.id)).toEqual(["5"]);
  });

  it("returns nothing for a hub without listings", () => {
    expect(hubMatches(byCity, "texas", "allen")).toEqual([]);
  });
});
