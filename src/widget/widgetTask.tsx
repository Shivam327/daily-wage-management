import { registerWidgetTaskHandler, requestWidgetUpdate, type WidgetTaskHandlerProps } from "react-native-android-widget";
import { getWidgetNumbers } from "@/services/SummaryService";
import { SummaryWidget } from "./SummaryWidget";

export const WIDGET_NAME = "SummaryWidget";

const render = async (width = 300) => <SummaryWidget numbers={await getWidgetNumbers().catch(() => null)} width={width} />;

// Re-render every placed widget; called when the app goes to background and after PIN changes.
export const refreshWidget = (): Promise<void> =>
  requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: ({ width }) => render(width) }).catch(() => undefined);

registerWidgetTaskHandler(async ({ widgetAction, widgetInfo, renderWidget }: WidgetTaskHandlerProps) => {
  if (widgetAction === "WIDGET_DELETED") return;
  renderWidget(await render(widgetInfo.width));
});
