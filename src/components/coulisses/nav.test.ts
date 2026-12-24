import { describe, expect, it } from "vitest";
import { currentPost } from "./nav";

describe("currentPost", () => {
  it.each([
    ["/coulisses", "dashboard"],
    ["/fr/coulisses", "dashboard"],
    ["/coulisses/demandes", "requests"],
    ["/coulisses/cheikh-2-0", "cheikh"],
    ["/coulisses/boussole", "compass"],
    ["/coulisses/boussole/taches", "notebooks"],
  ])("%s ouvre le poste %s", (path, post) => {
    expect(currentPost(path)).toBe(post);
  });
});
