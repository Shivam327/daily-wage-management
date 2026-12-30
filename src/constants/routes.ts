export const ROOT_TAB_ROUTES = {
  home: "Home",
  attendance: "Attendance",
  workersStack: "WorkersStack",
  sitesStack: "SitesStack",
  moreStack: "MoreStack",
} as const;

export const WORKER_STACK_ROUTES = {
  list: "WorkersList",
  detail: "WorkerDetail",
} as const;

export const SITE_STACK_ROUTES = {
  list: "SitesList",
  detail: "SiteDetail",
  billDetail: "BillDetail",
  billEditor: "BillEditor",
} as const;

export const MORE_STACK_ROUTES = {
  home: "MoreHome",
  insights: "Insights",
  settings: "Settings",
  about: "About",
  export: "Export",
  siteTypes: "SiteTypes",
  itemCatalogue: "ItemCatalogue",
  businessDetails: "BusinessDetails",
  billTemplates: "BillTemplates",
  allBills: "AllBills",
  importWorkersFromContacts: "ImportWorkersFromContacts",
} as const;
