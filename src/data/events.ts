import type { BoardMeetingSchedule, CalendarEvent } from "@/types";

export type { CalendarEvent };

export const defaultBoardMeetingSchedule: BoardMeetingSchedule = {
  scheduleLabel: "Third Wednesday of each month",
  weekday: 3,
  weekOfMonth: 3,
  startHour: 19,
  startMinute: 0,
  endHour: 20,
  endMinute: 30,
  timeLabel: "7:00 – 8:30 PM",
  location: "Parkside Clubhouse & Google Meet",
  description:
    "All homeowners are welcome. Each meeting opens with a resident forum where you can raise questions or concerns. To add an item to the agenda, email the board at least one week before the meeting.",
};

export const calendarEventsData: CalendarEvent[] = [
  {
    id: "event-1",
    title: "Monthly HOA Board of Directors Meeting",
    date: "Third Wednesday of each month",
    time: "7:00 PM - 8:30 PM",
    location: "Virtual (Google Meet) & Parkside Clubhouse",
    category: "Meeting",
    description: "Regular monthly session covering budget review, architectural appeals, vendor contracts, and open resident floor.",
    order: 0,
  },
  {
    id: "event-2",
    title: "Annual Membership General Meeting & Elections",
    date: "January (Annual)",
    time: "7:00 PM",
    location: "Parkside Clubhouse / Virtual Hybrid",
    category: "Meeting",
    description: "Annual presentation of financial statements, reserve study updates, committee recaps, and voting for open board seats.",
    order: 1,
  },
  {
    id: "event-3",
    title: "Spring Community Beautification & Mulching",
    date: "April (Spring)",
    time: "9:00 AM - 1:00 PM",
    location: "Brook Haven Central Common Green",
    category: "Social",
    description: "Neighborhood volunteer planting day and spring common ground cleanup. Light refreshments provided.",
    order: 2,
  },
  {
    id: "event-4",
    title: "Annual Asphalt Sealing & Parking Line Restriping",
    date: "Scheduled Bi-annually (Fall)",
    time: "All Day",
    location: "Oakgrove Rd & Visitor Parking Bays",
    category: "Maintenance",
    description: "Notice will be distributed 72 hours prior with temporary alternative parking instructions.",
    order: 3,
  },
];

