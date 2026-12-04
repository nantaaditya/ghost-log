import { AppTopBar } from "@/components/layout/AppNav";
import { getUnreadTotal } from "@/lib/coach/unread";
import { getActiveViewer } from "@/lib/coach/viewer";

/** The same title bar as the home page, so writing a report is not a dead end. */
export default async function ReportLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getActiveViewer();
  // Each page does its own sign-in redirect; without a viewer there is just nothing to put in the bar.
  if (!viewer) return children;

  return (
    <>
      <AppTopBar
        userName={viewer.name}
        isAdmin={viewer.role === "admin"}
        unreadMessages={await getUnreadTotal(viewer)}
        current="report"
      />
      {children}
    </>
  );
}
