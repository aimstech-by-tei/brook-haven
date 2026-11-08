# Brook Haven HOA — Modern Web Platform

A modern, high-performance web portal built for the **Brook Haven Homeowners Association** in Manassas, Virginia. Migrated from legacy Google Sites to **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

---

## 🌟 Key Features

* **Instant Document Hub**: Self-hosts all 22 official association documents (Bylaws, ARC Guidelines, Resolutions 2007–2023, Meeting Minutes 2015–2022, and Floor Plans) with in-browser PDF preview and direct downloads.
* **Global Fuzzy Search (`Cmd/Ctrl+K` & `/search`)**: Real-time client-side search powered by `Fuse.js`, indexing all pages, documents, announcements, services, and floor plans.
* **Live Trash & Recycling Schedule**: Dynamic day-of-week widget calculating real-time pickup countdowns for Tuesday/Friday trash, Friday recycling, and Wednesday yard waste.
* **Architectural Review Assistant (ARC)**: Digital checklist, guidelines, and application submission helper for property improvements.
* **Floor Plans Gallery**: Architectural blueprints, specifications, and layout highlights for the Fulton, Pinewood, and Princeton models.
* **Board & Governance Directory**: Active board director profiles, term timelines, and annual candidate nomination forms.
* **Management & Dues Portal**: Direct contact channels for Community Management Group, dues payment instructions, and Virginia POAA resale disclosure details.
* **Announcements Archive**: Complete historical record of 20 official board notifications and meeting minutes summaries.

---

## 🛠️ Tech Stack & Architecture

* **Framework**: [Next.js](https://nextjs.org/) (App Router, Server & Client Components)
* **Language**: [TypeScript](https://www.typescriptlang.org/)
* **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
* **Icons**: [Lucide React](https://lucide.dev/)
* **Search Engine**: [Fuse.js](https://fusejs.io/)
* **Content Layer**: Type-safe local data files (`src/data/`) with zero database dependency.

---

## 📁 Project Structure

```
├── downloaded_documents/       # Local archive of original scraped documents
├── public/
│   ├── documents/              # Self-hosted PDFs and DOCX files for direct serving
│   └── favicon.svg             # Community brand favicon
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with Navbar, Footer, and Cmd+K listener
│   │   ├── page.tsx            # Modern homepage with live widgets & highlights
│   │   ├── announcements/      # Announcements archive & dynamic [slug] pages
│   │   ├── calendar/           # Monthly meeting schedule & Google Calendar embed
│   │   ├── contact/            # ARC change request form & board contacts
│   │   ├── directory/          # Board of directors & election info
│   │   ├── documents/          # Filterable Document Hub & in-browser PDF viewer
│   │   ├── floor-plans/        # Townhome models gallery (Fulton, Pinewood, Princeton)
│   │   ├── management/         # Management company details & dues instructions
│   │   ├── search/             # Dedicated full-site search results page
│   │   └── services/           # Trash, recycling, landscaping & utilities
│   ├── components/
│   │   ├── layout/             # Navbar, Footer, Mobile Navigation
│   │   ├── ui/                 # Button, Card, Badge, Modal primitives
│   │   ├── search/             # CommandPalette (Cmd+K modal)
│   │   ├── documents/          # DocumentCard, PDFViewerModal
│   │   ├── services/           # TrashCountdownWidget, ServiceCard
│   │   ├── board/              # BoardMemberCard
│   │   └── forms/              # ARCRequestForm
│   ├── data/                   # Typed data stores (documents, announcements, board, services)
│   ├── lib/                    # Fuse.js search index & formatting utilities
│   └── types/                  # TypeScript interface definitions
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build for Production
```bash
npm run build
npm start
```

---

## 📝 Updating Content

All site content is cleanly separated into strongly-typed TypeScript files in `src/data/`:
* **Documents**: Add new PDFs or DOCX files to `public/documents/` and register them in `src/data/documents.ts`.
* **Announcements**: Add notices to `src/data/announcements.ts`.
* **Board Members**: Update term dates or director names in `src/data/board.ts`.
* **Services**: Adjust collection days or contact numbers in `src/data/services.ts`.
* **Events**: Add meeting dates or community events in `src/data/events.ts`.

All changes automatically re-index in the global `Cmd+K` search with zero extra configuration.
