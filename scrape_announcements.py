import urllib.request
import ssl
import json
import re
from bs4 import BeautifulSoup

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

announcements_slugs = [
    "2018-annual-board-meeting-scheduled",
    "2018-annual-hoa-meeting-minutes",
    "2019-annual-board-meeting-scheduled",
    "2019-meeting-minutes-available",
    "2021-annual-board-meeting-virtual",
    "2022-annual-meeting",
    "annual-hoa-board-meeting",
    "brook-haven-switching-to-new-management-company",
    "have-suggestions-for-improvements-youd-like-to-see-to-brook-haven",
    "hoa-board-election-to-be-held-682016",
    "hoa-board-elections-and-director-changes",
    "hoa-meeting-may-11th-2016-at-parkside-clubhouse",
    "hoa-meeting-wednesday-july-15th-2015-7pm",
    "letter-from-the-hoa-president-dave-amos",
    "new-hoa-election-meeting-scheduled-for-july-13th-at-7pm",
    "new-hoa-management-company",
    "notice-regarding-june-8th-2016-meeting",
    "oakgrove-rd-to-be-repainted-more-parking",
    "oakgrove-town-meeting-announcement",
    "waterside-development-approved"
]

results = []

for slug in announcements_slugs:
    url = f"https://www.brook-haven.org/announcements/{slug}"
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req, context=ctx, timeout=10).read().decode('utf-8', errors='ignore')
        soup = BeautifulSoup(html, 'html.parser')
        
        # Get title
        title = ""
        h1 = soup.find('h1')
        if h1:
            title = h1.get_text(strip=True)
        elif soup.title:
            title = soup.title.get_text(strip=True).replace(' - Brook Haven', '')
            
        # Get content
        # Find paragraphs that are part of the announcement body
        paragraphs = []
        for p in soup.find_all(['p', 'div']):
            text = p.get_text(strip=True)
            if len(text) > 20 and not any(nav in text for nav in ['Home', 'Community Services', 'Resource Center', 'Board Directory', 'Announcements2018', 'Republic Services']):
                if text not in paragraphs and not any(text in existing for existing in paragraphs):
                    paragraphs.append(text)

        # Extract date from title or slug or text
        date_str = ""
        date_match = re.search(r'(20\d\d)', slug)
        year = date_match.group(1) if date_match else "2018"
        
        results.append({
            "slug": slug,
            "title": title or slug.replace('-', ' ').title(),
            "year": year,
            "paragraphs": paragraphs[:5] # keep clean paragraphs
        })
        print(f"Parsed {slug}: {title} ({len(paragraphs)} paragraphs)")
    except Exception as e:
        print(f"Error {slug}: {e}")

with open('announcements_data.json', 'w', encoding='utf-8') as f:
    json.dump(results, f, indent=2)

print(f"Saved {len(results)} announcements to announcements_data.json")

