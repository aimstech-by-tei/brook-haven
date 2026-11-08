import urllib.request
import ssl
import re
from bs4 import BeautifulSoup

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

pages = [
    '/',
    '/home',
    '/community-services',
    '/resource-center',
    '/meeting-minutes',
    '/floor-plans',
    '/board-directory',
    '/hoa-management-company',
    '/calendar',
    '/mailing-list-subscription',
    '/announcements'
]

drive_links = {}

for p in pages:
    url = f'https://www.brook-haven.org{p}'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req, context=ctx, timeout=10).read().decode('utf-8', errors='ignore')
        soup = BeautifulSoup(html, 'html.parser')
        for a in soup.find_all('a', href=True):
            href = a['href']
            if 'drive.google.com' in href or 'docs.google.com' in href:
                text = a.get_text(strip=True) or href
                drive_links[href] = (p, text)
        for iframe in soup.find_all('iframe'):
            src = iframe.get('src', '')
            if 'drive.google.com' in src or 'docs.google.com' in src:
                drive_links[src] = (p, 'Iframe')
    except Exception as e:
        print(f'Error fetching {url}: {e}')

print(f"Total Google Drive/Docs links found: {len(drive_links)}")
for url, (page, text) in drive_links.items():
    print(f"[{page}] {text} -> {url}")

