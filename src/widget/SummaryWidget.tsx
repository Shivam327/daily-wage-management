import { FlexWidget, TextWidget } from "react-native-android-widget";
import type { WidgetNumbers } from "@/services/SummaryService";

const BLUE = "#1D4ED8";
const uri = (path: string) => ({ clickAction: "OPEN_URI" as const, clickActionData: { uri: `contractorflow://${path}` } });

const Stat = ({ label, value }: { label: string; value: string }) => (
  <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
    <TextWidget text={value} style={{ fontSize: 16, fontWeight: "bold", color: "#0F172A" }} />
    <TextWidget text={label} style={{ fontSize: 11, color: "#64748B" }} />
  </FlexWidget>
);

const Button = ({ label, path }: { label: string; path: string }) => (
  <FlexWidget
    {...uri(path)}
    style={{ flex: 1, height: 40, alignItems: "center", justifyContent: "center", backgroundColor: BLUE, borderRadius: 20 }}
  >
    <TextWidget text={label} style={{ fontSize: 13, fontWeight: "bold", color: "#FFFFFF" }} />
  </FlexWidget>
);

// numbers === null means amounts are hidden (PIN lock on).
// width is in dp; a narrow (3-cell) widget drops "Clients owe you" so the numbers do not clip.
export const SummaryWidget = ({ numbers, width }: { numbers: WidgetNumbers; width: number }) => (
  <FlexWidget style={{ width: "match_parent", height: "match_parent", flexDirection: "column", justifyContent: "space-between", padding: 14, backgroundColor: "#FFFFFF", borderRadius: 24 }}>
    <FlexWidget {...uri("home")} style={{ width: "match_parent", flexDirection: "column" }}>
      <TextWidget text="Contractor Flow" style={{ fontSize: 12, fontWeight: "bold", color: BLUE }} />
      {numbers ? (
        <FlexWidget style={{ width: "match_parent", flexDirection: "row", marginTop: 6 }}>
          <Stat label="Net this month" value={numbers.net} />
          {width >= 250 ? <Stat label="Clients owe you" value={numbers.clientsOwe} /> : null}
          <Stat label="Owed to workers" value={numbers.workersOwed} />
        </FlexWidget>
      ) : (
        <TextWidget text="Locked" style={{ fontSize: 16, fontWeight: "bold", color: "#0F172A", marginTop: 6 }} />
      )}
    </FlexWidget>
    <FlexWidget style={{ width: "match_parent", flexDirection: "row", flexGap: 8 }}>
      <Button label="Mark attendance" path="attendance" />
      <Button label="Payment in" path="home?quickAdd=income" />
    </FlexWidget>
  </FlexWidget>
);
