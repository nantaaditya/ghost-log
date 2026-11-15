import { Badge } from "@/components/ui/badge";

interface FlagBadgesProps {
  escalationCount: number;
  incidentCount: number;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "2 escalations" and "1 incident", spelled out, only for what there is. */
export default function FlagBadges({ escalationCount, incidentCount }: FlagBadgesProps) {
  if (escalationCount === 0 && incidentCount === 0) return null;
  return (
    <>
      {escalationCount > 0 && <Badge variant="destructive">{plural(escalationCount, "escalation", "escalations")}</Badge>}
      {incidentCount > 0 && <Badge variant="accent">{plural(incidentCount, "incident", "incidents")}</Badge>}
    </>
  );
}
