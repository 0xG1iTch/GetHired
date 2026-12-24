import { expect, test } from "vitest";
import { linkedinUrl, PublicProfileInput, websiteUrl } from "@/lib/public-profile";

test("a LinkedIn address is kept in one form, and only a person's page is accepted", () => {
  for (const typed of ["linkedin.com/in/some-one", "https://www.linkedin.com/in/some-one/", " https://ma.linkedin.com/in/some-one?utm_source=x "]) expect(linkedinUrl(typed)).toBe("https://www.linkedin.com/in/some-one");
  for (const bad of ["linkedin.com/company/x", "https://evil.com/linkedin.com/in/a", "some-one", "javascript:alert(1)"]) expect(linkedinUrl(bad)).toBeNull();
});
test("a website is https only, never a script or a hidden login", () => {
  expect(websiteUrl("my-site.com")).toBe("https://my-site.com/");
  expect(websiteUrl("http://my-site.com/work")).toBe("https://my-site.com/work");
  for (const bad of ["javascript:alert(1)", "localhost", "https://user:pass@my-site.com", "not a site"]) expect(websiteUrl(bad), bad).toBeNull();
});
test("an empty profile is valid, a part nobody knows is refused", () => {
  const empty = { isOpen: false, about: "", linkedin: "", website: "", shows: [] };
  expect(PublicProfileInput.parse(empty)).toEqual({ isOpen: false, about: null, linkedin: null, website: null, shows: [] });
  expect(PublicProfileInput.safeParse({ ...empty, shows: ["email"] }).success).toBe(false);
  expect(PublicProfileInput.safeParse({ ...empty, linkedin: "me" }).error?.issues[0].message).toContain("LinkedIn");
});
