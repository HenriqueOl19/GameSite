import { describe, expect, it } from "vitest";
import { compareLists, GROUP_MAX, type SideItem } from "../comparar";

const it_ = (slug: string, status: SideItem["status"], stars?: number): SideItem => ({ slug, name: slug.toUpperCase(), coverUrl: null, status, ...(stars ? { stars } : {}) });

describe("comparar listas", () => {
  it("separa o que os dois zeraram, o que um zerou e o outro quer, e o que jogam juntos", () => {
    const mine = [it_("hades", "zerei"), it_("celeste", "quero"), it_("tunic", "jogando"), it_("soma", "zerei"), it_("gta", "desejo"), it_("so-meu", "zerei")];
    const theirs = [it_("hades", "zerei"), it_("celeste", "zerei"), it_("tunic", "jogando"), it_("soma", "desejo"), it_("gta", "zerei"), it_("so-dela", "zerei")];
    const r = compareLists(mine, theirs);
    expect(r.common).toBe(5);
    expect(r.bothFinished.map((g) => g.slug)).toEqual(["hades"]);
    expect(r.theyFinishedYouWant.map((g) => g.slug)).toEqual(["celeste", "gta"]);
    expect(r.youFinishedTheyWant.map((g) => g.slug)).toEqual(["soma"]);
    expect(r.bothPlaying.map((g) => g.slug)).toEqual(["tunic"]);
  });

  it("notas lado a lado só nos jogos que os dois avaliaram", () => {
    const r = compareLists([it_("hades", "zerei", 5), it_("soma", "zerei", 3)], [it_("hades", "zerei", 4), it_("soma", "zerei")]);
    expect(r.ratings).toEqual([{ slug: "hades", name: "HADES", coverUrl: null, mine: 5, theirs: 4 }]);
  });

  it("listas sem nada em comum", () => {
    const r = compareLists([it_("a", "zerei")], [it_("b", "zerei")]);
    expect(r).toMatchObject({ common: 0, bothFinished: [], theyFinishedYouWant: [], youFinishedTheyWant: [], bothPlaying: [], ratings: [] });
  });

  it("cada grupo tem um limite", () => {
    const many = Array.from({ length: GROUP_MAX + 5 }, (_, i) => it_(`g${i}`, "zerei"));
    const r = compareLists(many, many);
    expect(r.bothFinished).toHaveLength(GROUP_MAX);
    expect(r.common).toBe(GROUP_MAX + 5);
  });
});
