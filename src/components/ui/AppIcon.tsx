import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@/theme/ThemeProvider";

export type AppIconName =
  | "home"
  | "attendance"
  | "workers"
  | "sites"
  | "insights"
  | "settings"
  | "more"
  | "import"
  | "money"
  | "location"
  | "calendar"
  | "list"
  | "add"
  | "edit"
  | "delete"
  | "whatsapp"
  | "phone"
  | "export"
  | "filter"
  | "sort"
  | "statement"
  | "back"
  | "forward"
  | "down"
  | "close"
  | "check"
  | "search"
  | "lock";

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ name, size = 20, color }) => {
  const { theme } = useAppTheme();

  const map: Record<AppIconName, string> = {
    home: "home-outline",
    attendance: "calendar-number-outline",
    workers: "people-outline",
    sites: "business-outline",
    insights: "stats-chart-outline",
    settings: "settings-outline",
    more: "ellipsis-horizontal-outline",
    import: "person-add-outline",
    money: "cash-outline",
    location: "location-outline",
    calendar: "calendar-outline",
    list: "list-outline",
    add: "add-circle-outline",
    edit: "pencil-outline",
    delete: "trash-outline",
    whatsapp: "logo-whatsapp",
    phone: "call-outline",
    export: "share-outline",
    filter: "filter-outline",
    sort: "swap-vertical-outline",
    statement: "document-text-outline",
    back: "chevron-back",
    forward: "chevron-forward",
    down: "chevron-down",
    close: "close-outline",
    check: "checkmark-circle",
    search: "search-outline",
    lock: "lock-closed-outline",
  };

  return (
    <Ionicons
      name={map[name] as any}
      size={size}
      color={color ?? theme.colors.textPrimary}
    />
  );
};
