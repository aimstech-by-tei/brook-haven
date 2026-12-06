import { BoardMember, ManagementCompany } from "@/types";

export const boardMembersData: BoardMember[] = [
  {
    id: "board-1",
    name: "Toya Poudyal",
    title: "Board Director",
    termStart: "January 2024",
    termEnd: "January 2027",
    email: "directors@brook-haven.org",
    active: true,
    order: 0,
  },
  {
    id: "board-2",
    name: "Apurva Patel",
    title: "Board Director",
    termStart: "January 2025",
    termEnd: "January 2028",
    email: "directors@brook-haven.org",
    active: true,
    order: 1,
  },
  {
    id: "board-3",
    name: "Jeff Garnett",
    title: "Board Director",
    termStart: "January 2026",
    termEnd: "January 2029",
    email: "directors@brook-haven.org",
    active: true,
    order: 2,
  },
];

export const managementCompanyData: ManagementCompany = {
  name: "Community Management Group",
  address: "8809 Sudley Road, Suite 204, Manassas, VA 20110",
  mailingAddress: "Brook Haven HOA, 8809 Sudley Rd, Suite 204, Manassas, VA 20110",
  phone: "703-564-0534",
  email: "brooksassemblagehoa@gmail.com",
  boardEmail: "directors@brook-haven.org",
  officeHours: "Monday - Friday: 9:00 AM - 5:00 PM",
  portalUrl: "https://www.brook-haven.org/hoa-management-company",
  servicesHandled: [
    "HOA Dues & Assessment Payments",
    "Account Inquiries & Resale Disclosure Packages",
    "Violation Notices & Covenant Compliance",
    "Maintenance Dispatch for Common Elements",
  ],
};

