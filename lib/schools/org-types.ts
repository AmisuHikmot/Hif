/** What kind of organisation runs classes in HIF. A school is the default. */
export const ORG_TYPES = [
  { value: "school", label: "School" },
  { value: "mosque", label: "Mosque" },
  { value: "islamic_centre", label: "Islamic centre" },
  { value: "club", label: "Club" },
  { value: "mssn", label: "MSSN branch" },
] as const

export type OrgType = (typeof ORG_TYPES)[number]["value"]

export const isOrgType = (v: unknown): v is OrgType => ORG_TYPES.some((t) => t.value === v)
