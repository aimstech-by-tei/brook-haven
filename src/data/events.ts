export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: "Meeting" | "Service" | "Social" | "Maintenance";
  description: string;
}

export const calendarEventsData: CalendarEvent[] = [
  {
    id: "event-1",
    title: "Monthly HOA Board of Directors Meeting",
    date: "Third Wednesday of each month",
    time: "7:00 PM - 8:30 PM",
    location: "Virtual (Google Meet) & Parkside Clubhouse",
    category: "Meeting",
    description: "Regular monthly session covering budget review, architectural appeals, vendor contracts, and open resident floor.",
  },
  {
    id: "event-2",
    title: "Annual Membership General Meeting & Elections",
    date: "January (Annual)",
    time: "7:00 PM",
    location: "Parkside Clubhouse / Virtual Hybrid",
    category: "Meeting",
    description: "Annual presentation of financial statements, reserve study updates, committee recaps, and voting for open board seats.",
  },
  {
    id: "event-3",
    title: "Spring Community Beautification & Mulching",
    date: "April (Spring)",
    time: "9:00 AM - 1:00 PM",
    location: "Brook Haven Central Common Green",
    category: "Social",
    description: "Neighborhood volunteer planting day and spring common ground cleanup. Light refreshments provided.",
  },
  {
    id: "event-4",
    title: "Annual Asphalt Sealing & Parking Line Restriping",
    date: "Scheduled Bi-annually (Fall)",
    time: "All Day",
    location: "Oakgrove Rd & Visitor Parking Bays",
    category: "Maintenance",
    description: "Notice will be distributed 72 hours prior with temporary alternative parking instructions.",
  },
];

