import { useCrm } from "@/context/CrmContext";

/** División en la que se está trabajando y un filtro para quedarse con lo suyo. */
export function useScope() {
  const { divisionId, divisions } = useCrm();
  const division = divisions.find((d) => d.id === divisionId) ?? null;
  const inScope = <T extends { divisionId: string }>(list: T[]): T[] =>
    division ? list.filter((x) => x.divisionId === division.id) : list;
  return { division, inScope };
}
