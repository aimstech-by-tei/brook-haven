import { Bell } from "lucide-react";
import { AnnouncementsClient } from "@/components/announcements/AnnouncementsClient";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAnnouncements } from "@/lib/cms";

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();

  return (
    <>
      <PageHeader
        eyebrow="Community bulletin"
        icon={Bell}
        title="Announcements & notices"
        description="Official board announcements about meetings, elections, parking changes and management updates — the complete archive."
        breadcrumbs={[{ label: "Announcements" }]}
      />
      <AnnouncementsClient announcements={announcements} />
    </>
  );
}
