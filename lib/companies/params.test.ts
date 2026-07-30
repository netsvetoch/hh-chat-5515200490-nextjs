import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { PAGE_SIZE, parseCompaniesSearchParams } from "./params.ts"

describe("parseCompaniesSearchParams", () => {
  it("returns defaults for empty input", () => {
    assert.deepEqual(parseCompaniesSearchParams({}), {
      q: "",
      cityId: null,
      page: 1,
    })
  })

  it("trims q and parses city and page", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ q: "  acme ", city: "3", page: "2" }),
      { q: "acme", cityId: 3, page: 2 }
    )
  })

  it("rejects invalid city and page", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ city: "x", page: "0" }),
      { q: "", cityId: null, page: 1 }
    )
    assert.deepEqual(
      parseCompaniesSearchParams({ city: "-1", page: "-5" }),
      { q: "", cityId: null, page: 1 }
    )
  })

  it("uses first value when param is an array", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ q: ["a", "b"], city: ["7"], page: ["3"] }),
      { q: "a", cityId: 7, page: 3 }
    )
  })

  it("exports PAGE_SIZE 50", () => {
    assert.equal(PAGE_SIZE, 50)
  })
})
